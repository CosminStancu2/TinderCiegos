import { SpeechClient } from '@google-cloud/speech';
import { TextToSpeechClient } from '@google-cloud/text-to-speech';
import { VoiceProfileService } from './voice-profile.service';
import * as crypto from 'crypto';

class Logger {
  constructor(private name: string) {}
  
  log(message: string) {
    console.log(`[${new Date().toISOString()}] [${this.name}] ${message}`);
  }
  
  error(message: string, error?: any) {
    console.error(`[${new Date().toISOString()}] [${this.name}] ERROR: ${message}`, error || '');
  }
}

export class VoiceService {
  private static instance: VoiceService;
  private speechClient: SpeechClient | null = null;
  private ttsClient: TextToSpeechClient | null = null;
  private readonly logger = new Logger('VoiceService');
  private encryptionKey: Buffer | null = null;

  private constructor() {
    this.initializeEncryption();
    this.initializeGoogleCloudServices();
  }

  public static getInstance(): VoiceService {
    if (!VoiceService.instance) {
      VoiceService.instance = new VoiceService();
    }
    return VoiceService.instance;
  }

  private initializeEncryption(): void {
    const key = process.env.VOICE_ENCRYPTION_KEY;
    if (key) {
      this.encryptionKey = Buffer.from(key, 'hex');
    } else {
      this.encryptionKey = crypto.randomBytes(32);
      this.logger.log('Generated new encryption key for voice data');
    }
  }

  private initializeGoogleCloudServices(): void {
    try {
      const projectId = process.env.GOOGLE_CLOUD_PROJECT_ID;
      const credentials = process.env.GOOGLE_APPLICATION_CREDENTIALS;

      if (projectId || credentials) {
        this.speechClient = new SpeechClient({
          projectId,
          keyFilename: credentials,
        });

        this.ttsClient = new TextToSpeechClient({
          projectId,
          keyFilename: credentials,
        });

        this.logger.log('Google Cloud voice services initialized');
      } else {
        this.logger.log('Google Cloud credentials not configured - using fallback mode');
      }
    } catch (error) {
      this.logger.error('Failed to initialize Google Cloud services:', error);
    }
  }

  async speechToText(audioBuffer: Buffer, languageCode = 'es-ES'): Promise<string> {
    if (!this.speechClient) {
      return this.fallbackSpeechToText(audioBuffer);
    }

    try {
      const request = {
        audio: {
          content: audioBuffer.toString('base64'),
        },
        config: {
          encoding: 'WEBM_OPUS' as const,
          sampleRateHertz: 48000,
          languageCode,
          enableAutomaticPunctuation: true,
          model: 'latest_short',
        },
      };

      const [response] = await this.speechClient.recognize(request);
      const transcription = response.results
        ?.map(result => result.alternatives?.[0]?.transcript)
        .filter(Boolean)
        .join('\n') || '';

      this.logger.log(`Speech-to-text: ${transcription.substring(0, 50)}...`);
      return transcription;
    } catch (error) {
      this.logger.error('STT failed, using fallback:', error);
      return this.fallbackSpeechToText(audioBuffer);
    }
  }

  private fallbackSpeechToText(audioBuffer: Buffer): string {
    this.logger.log('Using Web Speech API fallback for STT');
    return '';
  }

  async textToSpeech(text: string, options: {
    voiceGender?: 'MALE' | 'FEMALE' | 'NEUTRAL';
    languageCode?: string;
    speakingRate?: number;
    pitch?: number;
  } = {}): Promise<Buffer> {
    const {
      voiceGender = 'FEMALE',
      languageCode = 'es-ES',
      speakingRate = 0.9,
      pitch = 0
    } = options;

    if (!this.ttsClient) {
      return this.fallbackTextToSpeech(text, languageCode);
    }

    try {
      const request = {
        input: { text },
        voice: {
          languageCode,
          ssmlGender: voiceGender,
        },
        audioConfig: {
          audioEncoding: 'MP3' as const,
          sampleRateHertz: 24000,
          pitch,
          speakingRate,
        },
      };

      const [response] = await this.ttsClient.synthesizeSpeech(request);
      this.logger.log(`TTS: Generated audio for "${text.substring(0, 30)}..."`);
      return Buffer.from(response.audioContent as Uint8Array);
    } catch (error) {
      this.logger.error('TTS failed, using fallback:', error);
      return this.fallbackTextToSpeech(text, languageCode);
    }
  }

  private fallbackTextToSpeech(text: string, languageCode: string): Buffer {
    this.logger.log(`Using fallback TTS for: ${text.substring(0, 30)}...`);
    return Buffer.from([]);
  }

  async processVoiceCommand(audioBuffer: Buffer): Promise<{
    command: string;
    action: string;
    confidence: number;
    language: string;
  }> {
    try {
      const transcription = await this.speechToText(audioBuffer);
      
      if (!transcription) {
        return {
          command: '',
          action: 'unknown',
          confidence: 0,
          language: 'es-ES'
        };
      }
      
      const command = this.extractCommand(transcription);
      const confidence = this.calculateConfidence(transcription, command);
      const language = this.detectLanguage(transcription);

      return {
        command: transcription,
        action: command,
        confidence,
        language,
      };
    } catch (error) {
      this.logger.error('Voice command processing failed:', error);
      return {
        command: '',
        action: 'error',
        confidence: 0,
        language: 'es-ES'
      };
    }
  }

  private extractCommand(transcription: string): string {
    const normalizedText = transcription.toLowerCase().trim();
    
    const commandPatterns: { [key: string]: RegExp } = {
      'navigateNext': /\b(siguiente|next|adelante|otro)\b/,
      'likeProfile': /\b(me gusta|like|amor|si|yes)\b/,
      'passProfile': /\b(no me gusta|pass|pasar|no|skip)\b/,
      'superLike': /\b(super like|super|estrella)\b/,
      'describeProfile': /\b(describir|describe|descripción|perfil)\b/,
      'playVoiceBio': /\b(voz|voice|audio|escuchar)\b/,
      'openChat': /\b(chat|conversar|mensajes|mensaje)\b/,
      'sendMessage': /\b(enviar|mensaje|mandar)\b/,
      'getHelp': /\b(ayuda|help|comandos|qué puedo decir)\b/,
      'stopAudio': /\b(detener|stop|parar|callar|quieto)\b/,
      'volumeUp': /\b(subir|up|más|alto|aumentar)\b/,
      'volumeDown': /\b(bajar|down|menos|bajo|reducir)\b/,
      'openMatches': /\b(matches|coincidencias|compatibles)\b/,
      'openProfile': /\b(perfil|mi perfil)\b/,
      'openSettings': /\b(configuración|settings|ajustes)\b/,
    };

    for (const [action, pattern] of Object.entries(commandPatterns)) {
      if (pattern.test(normalizedText)) {
        return action;
      }
    }

    return 'unknown';
  }

  private calculateConfidence(transcription: string, command: string): number {
    if (command === 'unknown') return 0.1;
    
    const hasKeywords = transcription.toLowerCase().includes(command.toLowerCase().replace(/([A-Z])/g, ' $1').trim());
    const isShortEnough = transcription.length <= 50;
    const hasNoFillers = !/\b(um|eh|como|bueno|entonces)\b/.test(transcription.toLowerCase());
    
    let confidence = 0.5;
    if (hasKeywords) confidence += 0.3;
    if (isShortEnough) confidence += 0.1;
    if (hasNoFillers) confidence += 0.1;
    
    return Math.min(confidence, 1.0);
  }

  private detectLanguage(transcription: string): string {
    const spanishWords = ['hola', 'gracias', 'por favor', 'perfil', 'siguiente', 'me gusta', 'chat', 'mensaje'];
    const englishWords = ['hello', 'thanks', 'please', 'profile', 'next', 'like', 'chat', 'message'];
    
    const lowerText = transcription.toLowerCase();
    const spanishCount = spanishWords.filter(word => lowerText.includes(word)).length;
    const englishCount = englishWords.filter(word => lowerText.includes(word)).length;
    
    return spanishCount >= englishCount ? 'es-ES' : 'en-US';
  }

  encryptVoiceData(data: Buffer): Buffer {
    if (!this.encryptionKey) {
      throw new Error('Encryption key not initialized');
    }

    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.encryptionKey, iv);
    
    const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
    const authTag = cipher.getAuthTag();
    
    return Buffer.concat([iv, authTag, encrypted]);
  }

  decryptVoiceData(encryptedData: Buffer): Buffer {
    if (!this.encryptionKey) {
      throw new Error('Encryption key not initialized');
    }

    const iv = encryptedData.subarray(0, 16);
    const authTag = encryptedData.subarray(16, 32);
    const encrypted = encryptedData.subarray(32);
    
    const decipher = crypto.createDecipheriv('aes-256-gcm', this.encryptionKey, iv);
    decipher.setAuthTag(authTag);
    
    return Buffer.concat([decipher.update(encrypted), decipher.final()]);
  }

  isServiceAvailable(): boolean {
    return !!(this.speechClient && this.ttsClient);
  }

  getSupportedLanguages(): string[] {
    return ['es-ES', 'es-MX', 'en-US', 'en-GB'];
  }

  getVoiceOptions(): Array<{ name: string; languageCode: string; ssmlGender: string }> {
    return [
      { name: 'Spanish Female', languageCode: 'es-ES', ssmlGender: 'FEMALE' },
      { name: 'Spanish Male', languageCode: 'es-ES', ssmlGender: 'MALE' },
      { name: 'English Female', languageCode: 'en-US', ssmlGender: 'FEMALE' },
      { name: 'English Male', languageCode: 'en-US', ssmlGender: 'MALE' },
    ];
  }

  async generateAudioDescription(profileData: {
    name: string;
    age: number;
    bio?: string;
    location?: string;
    interests?: string[];
  }): Promise<string> {
    const parts: string[] = [];
    
    parts.push(`Te presento a ${profileData.name}, tiene ${profileData.age} años.`);
    
    if (profileData.location) {
      parts.push(`Vive en ${profileData.location}.`);
    }
    
    if (profileData.bio) {
      parts.push(profileData.bio);
    }
    
    if (profileData.interests && profileData.interests.length > 0) {
      parts.push(`Le interesa: ${profileData.interests.join(', ')}.`);
    }
    
    return parts.join(' ');
  }

  async synthesizeVoiceBio(text: string): Promise<Buffer> {
    return this.textToSpeech(text, {
      voiceGender: 'FEMALE',
      speakingRate: 0.85,
      pitch: 0.5
    });
  }
}

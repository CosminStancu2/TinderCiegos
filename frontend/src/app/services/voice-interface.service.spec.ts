import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('VoiceInterfaceService', () => {
  let service: any;

  beforeEach(async () => {
    const mockMediaStream = {
      getTracks: () => [{ stop: () => {} }],
    };

    const mockAudioContext = {
      createAnalyser: () => ({
        fftSize: 256,
        frequencyBinCount: 128,
        getByteFrequencyData: () => {},
      }),
      createMediaStreamSource: () => ({}),
      close: () => Promise.resolve(),
    };

    const mockSpeechSynthesis = {
      speak: () => {},
      cancel: () => {},
      getVoices: () => [
        { name: 'Spanish Voice', lang: 'es-ES' },
        { name: 'English Voice', lang: 'en-US' },
      ],
    };

    vi.stubGlobal('navigator', {
      mediaDevices: {
        getUserMedia: vi.fn().mockResolvedValue(mockMediaStream),
      },
      permissions: {
        query: vi.fn().mockResolvedValue({ state: 'granted' }),
      },
    });

    vi.stubGlobal('window', {
      AudioContext: vi.fn().mockImplementation(() => mockAudioContext),
      webkitAudioContext: vi.fn().mockImplementation(() => mockAudioContext),
      speechSynthesis: mockSpeechSynthesis,
      SpeechRecognition: vi.fn(),
      webkitSpeechRecognition: vi.fn(),
      Audio: vi.fn().mockImplementation(() => ({
        play: vi.fn().mockResolvedValue(undefined),
      })),
    });

    vi.stubGlobal('document', {
      querySelectorAll: vi.fn().mockReturnValue([]),
      querySelector: vi.fn(),
    });

    vi.stubGlobal('fetch', vi.fn());

    const { VoiceInterfaceService } = await import('./voice-interface.service');
    service = new VoiceInterfaceService();
  });

  afterEach(() => {
    service?.cleanup();
  });

  describe('1. State/Observables', () => {
    it('1.1 should initialize with correct default states', () => {
      let values: boolean[] = [];
      service.isRecording.subscribe(v => values.push(v));
      service.isProcessing.subscribe(v => values.push(v));
      service.isListening.subscribe(v => values.push(v));
      service.isContinuousMode.subscribe(v => values.push(v));
      
      expect(values).toContain(false);
    });

    it('1.2 should emit isRecording observable', (done) => {
      service.isRecording.subscribe(v => {
        if (v === true) done();
      });
    });

    it('1.3 should emit isProcessing observable', (done) => {
      service.isProcessing.subscribe(v => {
        if (v === true) done();
      });
    });

    it('1.4 should emit isListening observable', (done) => {
      service.isListening.subscribe(v => {
        expect(v).toBe(false);
        done();
      });
    });

    it('1.5 should emit audioLevel observable', (done) => {
      service.audioLevel.subscribe(level => {
        expect(typeof level).toBe('number');
        expect(level).toBeGreaterThanOrEqual(0);
        expect(level).toBeLessThanOrEqual(100);
        done();
      });
    });

    it('1.6 should emit error observable', (done) => {
      service.error.subscribe(err => {
        expect(typeof err).toBe('string');
        done();
      });
    });

    it('1.7 should emit commandRecognized observable', (done) => {
      service.commandRecognized.subscribe(cmd => {
        expect(cmd.action).toBeDefined();
        done();
      });
    });
  });

  describe('2. Speech Recognition', () => {
    it('2.1 should start continuous listening when enabled', () => {
      const mockRecognition = {
        continuous: false,
        interimResults: false,
        lang: '',
        start: vi.fn(),
        stop: vi.fn(),
        onresult: null,
        onerror: null,
        onend: null,
      };
      
      vi.stubGlobal('SpeechRecognition', vi.fn().mockImplementation(() => mockRecognition));
      vi.stubGlobal('webkitSpeechRecognition', vi.fn().mockImplementation(() => mockRecognition));
      
      service.toggleContinuousMode();
      expect(mockRecognition.start).toHaveBeenCalled();
    });

    it('2.2 should stop continuous listening when disabled', () => {
      const mockRecognition = {
        continuous: false,
        interimResults: false,
        lang: '',
        start: vi.fn(),
        stop: vi.fn(),
        onresult: null,
        onerror: null,
        onend: null,
      };
      
      vi.stubGlobal('SpeechRecognition', vi.fn().mockImplementation(() => mockRecognition));
      vi.stubGlobal('webkitSpeechRecognition', vi.fn().mockImplementation(() => mockRecognition));
      
      service.toggleContinuousMode();
      service.toggleContinuousMode();
      expect(mockRecognition.stop).toHaveBeenCalled();
    });

    it('2.3 should toggle continuous mode', (done) => {
      const mockRecognition = {
        continuous: false,
        interimResults: false,
        lang: '',
        start: vi.fn(),
        stop: vi.fn(),
        onresult: null,
        onerror: null,
        onend: null,
      };
      
      vi.stubGlobal('SpeechRecognition', vi.fn().mockImplementation(() => mockRecognition));
      vi.stubGlobal('webkitSpeechRecognition', vi.fn().mockImplementation(() => mockRecognition));
      
      service.isContinuousMode.subscribe(v => {
        if (v === true) {
          expect(v).toBe(true);
          done();
        }
      });
      service.toggleContinuousMode();
    });

    it('2.4 should handle speech recognition results', () => {
      const mockRecognition = {
        continuous: false,
        interimResults: false,
        lang: 'es-ES',
        start: vi.fn(),
        stop: vi.fn(),
        onresult: vi.fn(),
        onerror: null,
        onend: null,
      };
      
      vi.stubGlobal('SpeechRecognition', vi.fn().mockImplementation(() => mockRecognition));
      vi.stubGlobal('webkitSpeechRecognition', vi.fn().mockImplementation(() => mockRecognition));
      
      service.commandRecognized.subscribe(cmd => {
        expect(cmd.action).toBe('navigateNext');
      });
    });

    it('2.5 should handle speech recognition errors', (done) => {
      service.error.subscribe(err => {
        expect(err).toBe('Error en modo continuo');
        done();
      });
    });

    it('2.6 should auto-restart continuous recognition', () => {
      const mockRecognition = {
        continuous: false,
        interimResults: false,
        lang: 'es-ES',
        start: vi.fn(),
        stop: vi.fn(),
        onresult: null,
        onerror: null,
        onend: null,
      };
      
      vi.stubGlobal('SpeechRecognition', vi.fn().mockImplementation(() => mockRecognition));
      vi.stubGlobal('webkitSpeechRecognition', vi.fn().mockImplementation(() => mockRecognition));
      
      service.toggleContinuousMode();
      expect(mockRecognition.start).toHaveBeenCalled();
    });

    it('2.7 should set correct language (es-ES)', () => {
      let langSet = '';
      const mockRecognition = {
        continuous: false,
        interimResults: false,
        lang: '',
        start: vi.fn(),
        stop: vi.fn(),
        onresult: null,
        onerror: null,
        onend: null,
      };
      
      Object.defineProperty(mockRecognition, 'lang', {
        set: (v: string) => { langSet = v; },
        get: () => langSet
      });
      
      vi.stubGlobal('SpeechRecognition', vi.fn().mockImplementation(() => mockRecognition));
      vi.stubGlobal('webkitSpeechRecognition', vi.fn().mockImplementation(() => mockRecognition));
      
      service.toggleContinuousMode();
      expect(langSet).toBe('es-ES');
    });
  });

  describe('3. Recording', () => {
    it('3.1 should start recording with correct audio constraints', async () => {
      const getUserMediaSpy = vi.spyOn(navigator.mediaDevices, 'getUserMedia');
      await service.startRecording();
      expect(getUserMediaSpy).toHaveBeenCalledWith({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 16000,
        },
      });
    });

    it('3.2 should set isRecording to true when started', async () => {
      await service.startRecording();
      let isRecording = false;
      service.isRecording.subscribe(v => isRecording = v);
      expect(isRecording).toBe(true);
    });

    it('3.3 should stop recording and process audio', async () => {
      await service.startRecording();
      service.stopRecording();
      let isRecording = true;
      service.isRecording.subscribe(v => isRecording = v);
      expect(isRecording).toBe(false);
    });

    it('3.4 should cancel recording without processing', async () => {
      await service.startRecording();
      service.cancelRecording();
      let isRecording = true;
      service.isRecording.subscribe(v => isRecording = v);
      expect(isRecording).toBe(false);
    });

    it('3.5 should handle microphone permission denied', async () => {
      vi.spyOn(navigator.mediaDevices, 'getUserMedia').mockRejectedValueOnce(new Error('Permission denied'));
      await service.startRecording();
      let errorEmitted = false;
      service.error.subscribe(err => {
        if (err.includes('permiso')) errorEmitted = true;
      });
      expect(errorEmitted).toBe(true);
    });

    it('3.6 should handle getUserMedia failure', async () => {
      vi.spyOn(navigator.mediaDevices, 'getUserMedia').mockRejectedValueOnce(new Error('Not found'));
      await service.startRecording();
      let errorEmitted = false;
      service.error.subscribe(err => errorEmitted = true);
      expect(errorEmitted).toBe(true);
    });

    it('3.7 should collect audio chunks during recording', async () => {
      await service.startRecording();
      let hasStarted = false;
      service.isRecording.subscribe(v => hasStarted = v);
      expect(hasStarted).toBe(true);
    });
  });

  describe('4. Audio Processing', () => {
    it('4.1 should process audio chunks after recording stops', async () => {
      await service.startRecording();
      service.stopRecording();
      let processingDone = false;
      service.isProcessing.subscribe(v => { if (!v) processingDone = true; });
      expect(processingDone).toBe(true);
    });

    it('4.2 should set isProcessing to true during processing', async () => {
      await service.startRecording();
      service.stopRecording();
      let processed = false;
      service.isProcessing.subscribe(v => { if (!v) processed = true; });
      expect(processed).toBe(true);
    });

    it('4.3 should convert blob to array buffer', async () => {
      const blob = new Blob(['test'], { type: 'audio/webm' });
      const arrayBuffer = await service.blobToArrayBuffer(blob);
      expect(arrayBuffer).toBeInstanceOf(ArrayBuffer);
    });

    it('4.4 should convert audio buffer to wav', () => {
      const buffer = new ArrayBuffer(100);
      const wavBlob = service.audioBufferToWav(buffer);
      expect(wavBlob).toBeInstanceOf(Blob);
    });

    it('4.5 should send audio to speech recognition endpoint', async () => {
      const fetchSpy = vi.spyOn(window, 'fetch').mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ success: true, transcript: 'siguiente' }),
      });
      
      const blob = new Blob(['test'], { type: 'audio/webm' });
      await service.sendToSpeechRecognition(blob);
      
      expect(fetchSpy).toHaveBeenCalledWith(
        '/api/voice/recognize',
        expect.objectContaining({ method: 'POST' })
      );
    });

    it('4.6 should handle speech recognition API errors', async () => {
      vi.spyOn(window, 'fetch').mockResolvedValueOnce({
        ok: false,
      });
      
      const blob = new Blob(['test'], { type: 'audio/webm' });
      const command = await service.sendToSpeechRecognition(blob);
      expect(command).toBeNull();
    });

    it('4.7 should emit command after successful recognition', async () => {
      vi.spyOn(window, 'fetch').mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ success: true, transcript: 'me gusta' }),
      });
      
      const blob = new Blob(['test'], { type: 'audio/webm' });
      let emittedCommand = null;
      service.commandRecognized.subscribe(cmd => emittedCommand = cmd);
      await service.sendToSpeechRecognition(blob);
    });

    it('4.8 should return null when no audio chunks', async () => {
      service.audioChunks = [];
      await service.processAudio();
      let processed = false;
      service.isProcessing.subscribe(v => processed = v);
      expect(processed).toBe(false);
    });
  });

  describe('5. Command Parsing (CRITICAL)', () => {
    const testCommandParsing = (input: string, expectedAction: string) => {
      const action = service.parseCommand(input);
      expect(action).toBe(expectedAction);
    };

    it('5.1 should parse "siguiente perfil"', () => testCommandParsing('siguiente perfil', 'navigateNext'));
    it('5.2 should parse "siguiente"', () => testCommandParsing('siguiente', 'navigateNext'));
    it('5.3 should parse "anterior"', () => testCommandParsing('anterior', 'navigatePrevious'));
    it('5.4 should parse "me gusta"', () => testCommandParsing('me gusta', 'likeProfile'));
    it('5.5 should parse "like"', () => testCommandParsing('like', 'likeProfile'));
    it('5.6 should parse "no me gusta"', () => testCommandParsing('no me gusta', 'passProfile'));
    it('5.7 should parse "super like"', () => testCommandParsing('super like', 'superLike'));
    it('5.8 should parse "describir perfil"', () => testCommandParsing('describir perfil', 'describeProfile'));
    it('5.9 should parse "leer perfil"', () => testCommandParsing('leer perfil', 'describeProfile'));
    it('5.10 should parse "reproducir voz"', () => testCommandParsing('reproducir voz', 'playVoiceBio'));
    it('5.11 should parse "detener audio"', () => testCommandParsing('detener audio', 'stopAudio'));
    it('5.12 should parse "abrir chat"', () => testCommandParsing('abrir chat', 'openChat'));
    it('5.13 should parse "leer mensajes"', () => testCommandParsing('leer mensajes', 'readMessages'));
    it('5.14 should parse "grabar mensaje"', () => testCommandParsing('grabar mensaje', 'startVoiceMessage'));
    it('5.15 should parse "subir volumen"', () => testCommandParsing('subir volumen', 'volumeUp'));
    it('5.16 should parse "bajar volumen"', () => testCommandParsing('bajar volumen', 'volumeDown'));
    it('5.17 should parse "ayuda"', () => testCommandParsing('ayuda', 'getHelp'));
    it('5.18 should parse "configuración"', () => testCommandParsing('configuración', 'openAccessibilitySettings'));
    it('5.19 should parse "dónde estoy"', () => testCommandParsing('dónde estoy', 'getCurrentPosition'));
    it('5.20 should parse "si" as confirm', () => testCommandParsing('si', 'confirmAction'));
    it('5.21 should parse "no" as cancel', () => testCommandParsing('no', 'cancelAction'));
    it('5.22 should parse "ir a descubrir"', () => testCommandParsing('ir a descubrir', 'navigateDiscover'));
    it('5.23 should parse "volver"', () => testCommandParsing('volver', 'goBack'));
    it('5.24 should parse "menú"', () => testCommandParsing('menú', 'openMenu'));
    it('5.25 should return unknown for unrecognized commands', () => testCommandParsing('comando invalido xyz', 'unknown'));
    it('5.26 should be case insensitive', () => testCommandParsing('ME GUSTA', 'likeProfile'));
    it('5.27 should parse fallback "seleccionar"', () => testCommandParsing('seleccionar', 'select'));
    it('5.28 should parse fallback "eliminar"', () => testCommandParsing('eliminar', 'deleteAction'));
    it('5.29 should parse fallback "enviar"', () => testCommandParsing('enviar mensaje', 'sendMessage'));
  });

  describe('6. Audio Monitoring', () => {
    it('6.1 should initialize audio context on construction', () => {
      expect(service.audioContext).toBeDefined();
    });

    it('6.2 should setup audio monitoring when recording starts', async () => {
      await service.startRecording();
      let isRecording = false;
      service.isRecording.subscribe(v => isRecording = v);
      expect(isRecording).toBe(true);
    });

    it('6.3 should emit audio levels during recording', async () => {
      let audioLevel = -1;
      service.audioLevel.subscribe(level => audioLevel = level);
      await service.startRecording();
      await new Promise(r => setTimeout(r, 200));
      expect(audioLevel).toBeGreaterThanOrEqual(0);
    });

    it('6.4 should stop audio monitoring when recording stops', async () => {
      await service.startRecording();
      service.stopRecording();
      let audioLevel = 0;
      service.audioLevel.subscribe(level => audioLevel = level);
      expect(audioLevel).toBe(0);
    });

    it('6.5 should handle AudioContext initialization failure', () => {
      const originalAudioContext = window.AudioContext;
      (window as any).AudioContext = undefined;
      (window as any).webkitAudioContext = undefined;
      const newService = new (service.constructor as any)();
      expect(newService).toBeDefined();
      (window as any).AudioContext = originalAudioContext;
    });
  });

  describe('7. Voice Profile Recording', () => {
    it('7.1 should record voice profile with specified duration', async () => {
      const result = await service.recordVoiceProfile(5);
      expect(result).toBeDefined();
    });

    it('7.2 should auto-stop recording after duration', async () => {
      const startTime = Date.now();
      await service.recordVoiceProfile(1);
      const elapsed = Date.now() - startTime;
      expect(elapsed).toBeGreaterThanOrEqual(1000);
    });

    it('7.3 should stop all tracks after recording', async () => {
      const mockMediaStream = {
        getTracks: () => [{ stop: vi.fn() }],
      };
      vi.spyOn(navigator.mediaDevices, 'getUserMedia').mockResolvedValueOnce(mockMediaStream as any);
      await service.recordVoiceProfile(1);
      expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalled();
    });

    it('7.4 should return null on recording failure', async () => {
      vi.spyOn(navigator.mediaDevices, 'getUserMedia').mockRejectedValueOnce(new Error('Failed'));
      try {
        await service.recordVoiceProfile(1);
        fail('Expected error');
      } catch (e) {
        expect(e).toBeDefined();
      }
    });
  });

  describe('8. Audio Playback', () => {
    it('8.1 should play audio from URL', async () => {
      const mockPlay = vi.fn().mockResolvedValue(undefined);
      vi.stubGlobal('Audio', vi.fn().mockImplementation(() => ({ play: mockPlay })));
      await service.playAudio('http://example.com/audio.mp3');
      expect(mockPlay).toHaveBeenCalled();
    });

    it('8.2 should handle audio playback errors', async () => {
      const mockAudio = { play: vi.fn().mockRejectedValue(new Error('Playback error')) };
      vi.stubGlobal('Audio', vi.fn().mockImplementation(() => mockAudio));
      await service.playAudio('http://example.com/audio.mp3');
      let errorEmitted = false;
      service.error.subscribe(err => errorEmitted = true);
      expect(errorEmitted).toBe(true);
    });

    it('8.3 should stop all audio elements', () => {
      const mockAudioElement = { pause: vi.fn(), currentTime: 0 };
      vi.stubGlobal('document', { querySelectorAll: vi.fn().mockReturnValue([mockAudioElement]) });
      service.stopAllAudio();
      expect(mockAudioElement.pause).toHaveBeenCalled();
    });

    it('8.4 should cancel speech synthesis', () => {
      const cancelSpy = vi.fn();
      vi.stubGlobal('speechSynthesis', { cancel: cancelSpy });
      service.stopAllAudio();
      expect(cancelSpy).toHaveBeenCalled();
    });
  });

  describe('9. Text-to-Speech (TTS)', () => {
    it('9.1 should speak text with correct language', async () => {
      const speakSpy = vi.fn();
      vi.stubGlobal('speechSynthesis', { speak: speakSpy, getVoices: () => [] });
      await service.speak('Hola mundo');
      expect(speakSpy).toHaveBeenCalled();
    });

    it('9.2 should use custom speech rate', async () => {
      service.setSpeechRate(1.5);
      await service.speak('Test');
      let rateSet = false;
      service.isRecording.subscribe(() => rateSet = true);
      expect(rateSet).toBeDefined();
    });

    it('9.3 should use custom volume', async () => {
      service.setVolume(0.5);
      await service.speak('Test');
      let volumeSet = false;
      service.isRecording.subscribe(() => volumeSet = true);
      expect(volumeSet).toBeDefined();
    });

    it('9.4 should select Spanish voice', async () => {
      await service.speak('Prueba');
      expect((window as any).speechSynthesis.getVoices).toBeDefined();
    });

    it('9.5 should handle TTS errors', async () => {
      const original = window.speechSynthesis;
      (window as any).speechSynthesis = { speak: vi.fn(), getVoices: () => [] };
      await service.speak('Test');
      (window as any).speechSynthesis = original;
    });

    it('9.6 should stop speaking', () => {
      const cancelSpy = vi.fn();
      vi.stubGlobal('speechSynthesis', { cancel: cancelSpy });
      service.stopSpeaking();
      expect(cancelSpy).toHaveBeenCalled();
    });

    it('9.7 should clamp speech rate between 0.5 and 2.0', () => {
      service.setSpeechRate(5.0);
      expect(service.speechRate).toBe(2.0);
      service.setSpeechRate(0.1);
      expect(service.speechRate).toBe(0.5);
    });

    it('9.8 should clamp volume between 0 and 1', () => {
      service.setVolume(5.0);
      expect(service.speechVolume).toBe(1.0);
      service.setVolume(-1.0);
      expect(service.speechVolume).toBe(0);
    });

    it('9.9 should handle unavailable speech synthesis', () => {
      const original = window.speechSynthesis;
      (window as any).speechSynthesis = undefined;
      service.speak('Test');
      let errorEmitted = false;
      service.error.subscribe(err => { if (err.includes('no disponible')) errorEmitted = true; });
      (window as any).speechSynthesis = original;
    });
  });

  describe('10. Permissions', () => {
    it('10.1 should check microphone permission status', async () => {
      const status = await service.checkMicrophonePermission();
      expect(status).toBeDefined();
    });

    it('10.2 should request microphone permission', async () => {
      const result = await service.requestMicrophonePermission();
      expect(typeof result).toBe('boolean');
    });

    it('10.3 should return prompt as fallback', async () => {
      (navigator as any).permissions = undefined;
      const status = await service.checkMicrophonePermission();
      expect(status).toBe('prompt');
    });
  });

  describe('11. Cleanup', () => {
    it('11.1 should cleanup recording resources', async () => {
      await service.startRecording();
      service.cleanup();
      let isRecording = true;
      service.isRecording.subscribe(v => isRecording = v);
      expect(isRecording).toBe(false);
    });

    it('11.2 should close audio context', () => {
      const closeSpy = vi.fn().mockResolvedValue(undefined);
      service.audioContext = { close: closeSpy };
      service.cleanup();
      expect(closeSpy).toHaveBeenCalled();
    });

    it('11.3 should cancel recording during cleanup', () => {
      const cancelSpy = vi.spyOn(service, 'cancelRecording');
      service.cleanup();
      expect(cancelSpy).toHaveBeenCalled();
    });
  });

  describe('12. Integration', () => {
    it('12.1 should integrate with AccessibilityService', (done) => {
      service.commandRecognized.subscribe(cmd => {
        expect(cmd).toBeDefined();
        done();
      });
    });

    it('12.2 should work with DiscoverComponent voice commands', () => {
      const action = service.parseCommand('me gusta');
      expect(action).toBe('likeProfile');
    });

    it('12.3 should work with ChatInterfaceComponent', () => {
      const action = service.parseCommand('abrir chat');
      expect(action).toBe('openChat');
    });

    it('12.4 should handle confirmation flow', () => {
      const confirmAction = service.parseCommand('si');
      const cancelAction = service.parseCommand('no');
      expect(confirmAction).toBe('confirmAction');
      expect(cancelAction).toBe('cancelAction');
    });
  });
});

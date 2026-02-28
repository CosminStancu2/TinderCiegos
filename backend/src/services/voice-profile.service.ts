import { prisma } from '../lib/prisma';
import { CreateVoiceProfileInput } from '../types';

export class VoiceProfileService {
  private static instance: VoiceProfileService;

  private constructor() {}

  public static getInstance(): VoiceProfileService {
    if (!VoiceProfileService.instance) {
      VoiceProfileService.instance = new VoiceProfileService();
    }
    return VoiceProfileService.instance;
  }

  public async createVoiceProfile(profileData: CreateVoiceProfileInput) {
    return prisma.voiceProfile.create({
      data: {
        userId: profileData.userId,
        audioData: new Uint8Array(profileData.audioData),
        voicePrint: profileData.voicePrint,
      }
    });
  }

  public async getVoiceProfileByUserId(userId: string) {
    return prisma.voiceProfile.findUnique({
      where: { userId }
    });
  }

  public async updateVoiceProfile(userId: string, profileData: Partial<CreateVoiceProfileInput>) {
    const updateData: any = { ...profileData };
    if (updateData.audioData) {
      updateData.audioData = new Uint8Array(updateData.audioData);
    }
    
    return prisma.voiceProfile.update({
      where: { userId },
      data: updateData
    });
  }

  public async verifyVoiceProfile(voiceProfileId: string) {
    return prisma.voiceProfile.update({
      where: { id: voiceProfileId },
      data: { isVerified: true }
    });
  }

  public async deleteVoiceProfile(userId: string) {
    return prisma.voiceProfile.delete({
      where: { userId }
    });
  }

  public async getAllVoiceProfiles() {
    return prisma.voiceProfile.findMany({
      include: {
        user: {
          select: {
            id: true,
            email: true,
            profile: true
          }
        }
      }
    });
  }

  public async compareVoiceProfiles(userId1: string, userId2: string) {
    const [profile1, profile2] = await Promise.all([
      this.getVoiceProfileByUserId(userId1),
      this.getVoiceProfileByUserId(userId2)
    ]);

    if (!profile1 || !profile2) {
      throw new Error('One or both voice profiles not found');
    }

    if (!profile1.voicePrint || !profile2.voicePrint) {
      return {
        userId1,
        userId2,
        similarity: 0,
        compatibilityScore: 0
      };
    }

    const similarity = this.calculateVoiceSimilarity(profile1.voicePrint, profile2.voicePrint);
    
    return {
      userId1,
      userId2,
      similarity,
      compatibilityScore: Math.round(similarity * 100)
    };
  }

  private calculateVoiceSimilarity(voicePrint1: string, voicePrint2: string): number {
    // This is a simplified implementation
    // In reality, you'd use audio processing libraries for voice comparison
    const hash1 = this.simpleHash(voicePrint1);
    const hash2 = this.simpleHash(voicePrint2);
    
    const xor = hash1 ^ hash2;
    const setBits = this.countSetBits(xor);
    const totalBits = 32; // Assuming 32-bit hash
    const similarity = 1 - (setBits / totalBits);
    
    return Math.max(0, Math.min(1, similarity));
  }

  private simpleHash(str: string): number {
    let hash = 0;
    if (str.length === 0) return hash;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }

  private countSetBits(n: number): number {
    let count = 0;
    while (n) {
      count += n & 1;
      n >>= 1;
    }
    return count;
  }
}
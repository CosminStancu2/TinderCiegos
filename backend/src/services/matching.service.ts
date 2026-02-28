import { prisma } from '../lib/prisma';
import { VoiceProfileService } from './voice-profile.service';

export interface MatchScore {
  totalScore: number;
  voiceCompatibility: number;
  preferenceMatch: number;
  locationProximity: number;
}

export interface MatchPreferences {
  ageRange: { min: number; max: number };
  maxDistance: number;
  interestedIn: string[];
}

export class MatchingService {
  private static instance: MatchingService;
  private voiceProfileService: VoiceProfileService;

  private constructor() {
    this.voiceProfileService = VoiceProfileService.getInstance();
  }

  public static getInstance(): MatchingService {
    if (!MatchingService.instance) {
      MatchingService.instance = new MatchingService();
    }
    return MatchingService.instance;
  }

  public async calculateCompatibility(
    user1Id: string,
    user2Id: string,
    user1Preferences: MatchPreferences,
    user2Preferences: MatchPreferences
  ): Promise<MatchScore> {
    const [voiceScore, preferenceScore, locationScore] = await Promise.all([
      this.calculateVoiceCompatibility(user1Id, user2Id),
      this.calculatePreferenceMatch(user1Preferences, user2Preferences),
      this.calculateLocationScore(user1Id, user2Id)
    ]);

    const totalScore = Math.round(
      voiceScore * 0.4 +
      preferenceScore * 0.35 +
      locationScore * 0.25
    );

    return {
      totalScore,
      voiceCompatibility: voiceScore,
      preferenceMatch: preferenceScore,
      locationProximity: locationScore
    };
  }

  private async calculateVoiceCompatibility(user1Id: string, user2Id: string): Promise<number> {
    try {
      const [profile1, profile2] = await Promise.all([
        prisma.voiceProfile.findUnique({ where: { userId: user1Id } }),
        prisma.voiceProfile.findUnique({ where: { userId: user2Id } })
      ]);

      if (!profile1 || !profile2 || !profile1.voicePrint || !profile2.voicePrint) {
        return 50;
      }

      const voice1Attributes = this.extractVoiceAttributes(profile1.voicePrint);
      const voice2Attributes = this.extractVoiceAttributes(profile2.voicePrint);

      const similarity = this.calculateVoiceSimilarity(voice1Attributes, voice2Attributes);
      return Math.round(similarity * 100);
    } catch (error) {
      console.error('Voice compatibility calculation error:', error);
      return 50;
    }
  }

  private extractVoiceAttributes(voicePrint: string): {
    pitch: number;
    tempo: number;
    tone: number;
    intensity: number;
  } {
    try {
      const decoded = JSON.parse(Buffer.from(voicePrint, 'base64').toString());
      return {
        pitch: decoded.pitch || 0.5,
        tempo: decoded.tempo || 0.5,
        tone: decoded.tone || 0.5,
        intensity: decoded.intensity || 0.5
      };
    } catch {
      return { pitch: 0.5, tempo: 0.5, tone: 0.5, intensity: 0.5 };
    }
  }

  private calculateVoiceSimilarity(
    voice1: { pitch: number; tempo: number; tone: number; intensity: number },
    voice2: { pitch: number; tempo: number; tone: number; intensity: number }
  ): number {
    const differences = [
      Math.abs(voice1.pitch - voice2.pitch),
      Math.abs(voice1.tempo - voice2.tempo),
      Math.abs(voice1.tone - voice2.tone),
      Math.abs(voice1.intensity - voice2.intensity)
    ];

    const avgDifference = differences.reduce((a, b) => a + b, 0) / differences.length;
    return Math.max(0, 1 - avgDifference);
  }

  private calculatePreferenceMatch(
    user1Prefs: MatchPreferences,
    user2Prefs: MatchPreferences
  ): number {
    let score = 0;
    let factors = 0;

    const ageMatch = this.checkAgeCompatibility(
      user1Prefs.ageRange,
      user2Prefs.ageRange
    );
    score += ageMatch;
    factors++;

    const genderMatch = this.checkGenderMatch(
      user1Prefs.interestedIn,
      user2Prefs.interestedIn
    );
    score += genderMatch;
    factors++;

    return Math.round(score / factors);
  }

  private checkAgeCompatibility(
    range1: { min: number; max: number },
    range2: { min: number; max: number }
  ): number {
    const overlapMin = Math.max(range1.min, range2.min);
    const overlapMax = Math.min(range1.max, range2.max);

    if (overlapMin > overlapMax) return 0;

    const overlapSize = overlapMax - overlapMin;
    const range1Size = range1.max - range1.min;
    const range2Size = range2.max - range2.min;
    const maxOverlap = Math.max(range1Size, range2Size);

    return (overlapSize / maxOverlap) * 100;
  }

  private checkGenderMatch(interestedIn1: string[], interestedIn2: string[]): number {
    const hasMatch = interestedIn1.some(gender => interestedIn2.includes(gender));
    return hasMatch ? 100 : 0;
  }

  private async calculateLocationScore(user1Id: string, user2Id: string): Promise<number> {
    try {
      const [profile1, profile2] = await Promise.all([
        prisma.userProfile.findUnique({ where: { userId: user1Id } }),
        prisma.userProfile.findUnique({ where: { userId: user2Id } })
      ]);

      if (!profile1?.latitude || !profile1?.longitude ||
          !profile2?.latitude || !profile2?.longitude) {
        return 50;
      }

      const distance = this.calculateDistance(
        profile1.latitude,
        profile1.longitude,
        profile2.latitude,
        profile2.longitude
      );

      const maxDistanceKm = 100;
      if (distance <= 5) return 100;
      if (distance >= maxDistanceKm) return 0;

      return Math.round((1 - distance / maxDistanceKm) * 100);
    } catch {
      return 50;
    }
  }

  private calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {
    const R = 6371;
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(deg: number): number {
    return deg * (Math.PI / 180);
  }

  public async findPotentialMatches(
    userId: string,
    limit = 10
  ): Promise<any[]> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true }
    });

    if (!user?.profile) {
      return [];
    }

    const userPreferences = user.profile.preferences as any;

    const potentialMatches = await prisma.user.findMany({
      where: {
        id: { not: userId },
        profile: {
          age: {
            gte: userPreferences?.ageRange?.min || 18,
            lte: userPreferences?.ageRange?.max || 60
          }
        }
      },
      include: {
        profile: true,
        voiceProfile: true
      },
      take: 50
    });

    const matchedProfiles = await prisma.match.findMany({
      where: {
        OR: [
          { user1Id: userId },
          { user2Id: userId }
        ]
      },
      select: {
        user1Id: true,
        user2Id: true
      }
    });

    const matchedUserIds = new Set(
      matchedProfiles.flatMap(m => [m.user1Id, m.user2Id])
    );

    const filteredMatches = potentialMatches.filter(
      p => !matchedUserIds.has(p.id)
    );

    const scoredMatches = await Promise.all(
      filteredMatches.slice(0, limit * 2).map(async profile => {
        const compatibility = await this.calculateCompatibility(
          userId,
          profile.id,
          userPreferences,
          profile.profile?.preferences as any
        );

        return {
          ...profile,
          compatibilityScore: compatibility.totalScore,
          voiceCompatibility: compatibility.voiceCompatibility,
          preferenceMatch: compatibility.preferenceMatch,
          locationProximity: compatibility.locationProximity
        };
      })
    );

    return scoredMatches
      .sort((a, b) => b.compatibilityScore - a.compatibilityScore)
      .slice(0, limit);
  }

  public async createMatch(
    user1Id: string,
    user2Id: string,
    compatibilityScore: number
  ): Promise<any> {
    const existingMatch = await prisma.match.findFirst({
      where: {
        OR: [
          { user1Id, user2Id },
          { user1Id: user2Id, user2Id: user1Id }
        ]
      }
    });

    if (existingMatch) {
      return existingMatch;
    }

    return prisma.match.create({
      data: {
        user1Id,
        user2Id,
        voiceCompatibilityScore: compatibilityScore,
        status: 'PENDING'
      }
    });
  }

  public async getVoiceMatchingAnalytics(
    user1Id: string,
    user2Id: string
  ): Promise<any> {
    let analytics = await prisma.voiceMatchingAnalytics.findUnique({
      where: {
        user1Id_user2Id: {
          user1Id,
          user2Id
        }
      }
    });

    if (!analytics) {
      const voice1 = await prisma.voiceProfile.findUnique({
        where: { userId: user1Id }
      });
      const voice2 = await prisma.voiceProfile.findUnique({
        where: { userId: user2Id }
      });

      const voice1Attrs = voice1?.voicePrint ? this.extractVoiceAttributes(voice1.voicePrint) : null;
      const voice2Attrs = voice2?.voicePrint ? this.extractVoiceAttributes(voice2.voicePrint) : null;

      let speakingStyleMatch = 50;
      let accentCompatibility = 50;
      let conversationRhythmMatch = 50;

      if (voice1Attrs && voice2Attrs) {
        speakingStyleMatch = Math.round(
          (1 - Math.abs(voice1Attrs.tempo - voice2Attrs.tempo)) * 100
        );
        accentCompatibility = Math.round(
          (1 - Math.abs(voice1Attrs.tone - voice2Attrs.tone)) * 100
        );
        conversationRhythmMatch = Math.round(
          (1 - Math.abs(voice1Attrs.intensity - voice2Attrs.intensity)) * 100
        );
      }

      const voiceCompatibilityScore = Math.round(
        (speakingStyleMatch + accentCompatibility + conversationRhythmMatch) / 3
      );

      analytics = await prisma.voiceMatchingAnalytics.create({
        data: {
          user1Id,
          user2Id,
          voiceCompatibilityScore,
          speakingStyleMatch,
          accentCompatibility,
          conversationRhythmMatch
        }
      });
    }

    return analytics;
  }
}

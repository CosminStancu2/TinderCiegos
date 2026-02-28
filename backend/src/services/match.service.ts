import { prisma } from '../lib/prisma';
import { CreateMatchInput, CreateMessageInput } from '../types';
import { VoiceProfileService } from './voice-profile.service';

export class MatchService {
  private static instance: MatchService;
  private voiceProfileService: VoiceProfileService;

  private constructor() {
    this.voiceProfileService = VoiceProfileService.getInstance();
  }

  public static getInstance(): MatchService {
    if (!MatchService.instance) {
      MatchService.instance = new MatchService();
    }
    return MatchService.instance;
  }

  public async createMatch(matchData: CreateMatchInput) {
    // Calculate voice compatibility if not provided
    let voiceCompatibilityScore = matchData.voiceCompatibilityScore;
    
    if (voiceCompatibilityScore === undefined) {
      try {
        const voiceComparison = await this.voiceProfileService.compareVoiceProfiles(
          matchData.user1Id,
          matchData.user2Id
        );
        voiceCompatibilityScore = voiceComparison.compatibilityScore;
      } catch (error) {
        // If voice profiles don't exist, skip voice compatibility
        console.warn('Voice compatibility calculation failed:', error);
        voiceCompatibilityScore = 0;
      }
    }

    return prisma.match.create({
      data: {
        user1Id: matchData.user1Id,
        user2Id: matchData.user2Id,
        voiceCompatibilityScore,
      },
      include: {
        user1: {
          include: {
            profile: {
              include: {
                photos: true
              }
            }
          }
        },
        user2: {
          include: {
            profile: {
              include: {
                photos: true
              }
            }
          }
        }
      }
    });
  }

  public async getMatch(matchId: string) {
    return prisma.match.findUnique({
      where: { id: matchId },
      include: {
        user1: {
          include: {
            profile: {
              include: {
                photos: true
              }
            }
          }
        },
        user2: {
          include: {
            profile: {
              include: {
                photos: true
              }
            }
          }
        },
        messages: {
          orderBy: {
            createdAt: 'asc'
          },
          include: {
            sender: {
              select: {
                id: true,
                email: true,
                profile: true
              }
            }
          }
        }
      }
    });
  }

  public async getUserMatches(userId: string, status?: 'PENDING' | 'MATCHED' | 'REJECTED') {
    const where: any = {
      OR: [
        { user1Id: userId },
        { user2Id: userId }
      ]
    };

    if (status) {
      where.status = status;
    }

    return prisma.match.findMany({
      where,
      include: {
        user1: {
          include: {
            profile: {
              include: {
                photos: true
              }
            }
          }
        },
        user2: {
          include: {
            profile: {
              include: {
                photos: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
  }

  public async updateMatchStatus(matchId: string, status: 'PENDING' | 'MATCHED' | 'REJECTED') {
    return prisma.match.update({
      where: { id: matchId },
      data: { status }
    });
  }

  public async deleteMatch(matchId: string) {
    return prisma.match.delete({
      where: { id: matchId }
    });
  }

  public async findExistingMatch(user1Id: string, user2Id: string) {
    return prisma.match.findFirst({
      where: {
        OR: [
          { user1Id, user2Id },
          { user1Id: user2Id, user2Id: user1Id }
        ]
      }
    });
  }

  // Message operations
  public async createMessage(messageData: CreateMessageInput) {
    return prisma.message.create({
      data: {
        matchId: messageData.matchId,
        senderId: messageData.senderId,
        content: messageData.content,
        messageType: messageData.messageType,
        voiceData: messageData.voiceData ? new Uint8Array(messageData.voiceData) : undefined,
      },
      include: {
        sender: {
          select: {
            id: true,
            email: true,
            profile: true
          }
        }
      }
    });
  }

  public async getMatchMessages(matchId: string, limit: number = 50, offset: number = 0) {
    return prisma.message.findMany({
      where: { matchId },
      include: {
        sender: {
          select: {
            id: true,
            email: true,
            profile: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      skip: offset,
      take: limit
    });
  }

  public async deleteMessage(messageId: string, userId: string) {
    const message = await prisma.message.findUnique({
      where: { id: messageId }
    });

    if (!message) {
      throw new Error('Message not found');
    }

    if (message.senderId !== userId) {
      throw new Error('Unauthorized to delete this message');
    }

    return prisma.message.delete({
      where: { id: messageId }
    });
  }

  // Analytics methods
  public async getUserMatchStats(userId: string) {
    const matches = await prisma.match.findMany({
      where: {
        OR: [
          { user1Id: userId },
          { user2Id: userId }
        ]
      }
    });

    const stats = {
      total: matches.length,
      pending: matches.filter(m => m.status === 'PENDING').length,
      matched: matches.filter(m => m.status === 'MATCHED').length,
      rejected: matches.filter(m => m.status === 'REJECTED').length,
      averageVoiceCompatibility: 0
    };

    const voiceCompatibilityScores = matches
      .filter(m => m.voiceCompatibilityScore !== null)
      .map(m => m.voiceCompatibilityScore!);

    if (voiceCompatibilityScores.length > 0) {
      stats.averageVoiceCompatibility = voiceCompatibilityScores.reduce((a, b) => a + b, 0) / voiceCompatibilityScores.length;
    }

    return stats;
  }

  public async processSwipe(userId: string, targetUserId: string, action: 'like' | 'pass' | 'superlike') {
    // For now, simplified implementation without swipe tracking
    // Check if there's a mutual like (match)
    if (action === 'like' || action === 'superlike') {
      // Randomly create matches for demo purposes
      const isMatch = Math.random() > 0.7; // 30% chance of match for demo

      if (isMatch) {
        // Create a match
        const match = await this.createMatch({
          user1Id: userId,
          user2Id: targetUserId
        });

        return {
          isMatch: true,
          matchId: match.id,
          action,
          voiceCompatibilityScore: match.voiceCompatibilityScore
        };
      }
    }

    return {
      isMatch: false,
      action
    };
  }
}
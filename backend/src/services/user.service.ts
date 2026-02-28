import { prisma } from '../lib/prisma';
import { CreateUserInput, CreateProfileInput } from '../types';
import { AuthService } from './auth.service';

export class UserService {
  private static instance: UserService;
  private authService: AuthService;

  private constructor() {
    // Note: Services will be injected via ServiceContainer
  }

  public static getInstance(): UserService {
    if (!UserService.instance) {
      UserService.instance = new UserService();
    }
    return UserService.instance;
  }

  public setAuthService(authService: AuthService): void {
    this.authService = authService;
  }

  public async createUser(userData: CreateUserInput) {
    const hashedPassword = await this.authService.hashPassword(userData.password);
    
    return prisma.user.create({
      data: {
        email: userData.email,
        password: hashedPassword,
      },
      include: {
        profile: true
      }
    });
  }

  public async getUserByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
      include: {
        profile: true,
        voiceProfile: true
      }
    });
  }

  public async getUserById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      include: {
        profile: {
          include: {
            photos: true
          }
        },
        voiceProfile: true
      }
    });
  }

  public async createProfile(profileData: CreateProfileInput) {
    return prisma.userProfile.create({
      data: {
        userId: profileData.userId,
        name: profileData.name,
        age: profileData.age,
        gender: profileData.gender,
        preferences: profileData.preferences,
        bio: profileData.bio,
        location: profileData.location,
        latitude: profileData.latitude,
        longitude: profileData.longitude,
      }
    });
  }

  public async updateUserProfile(userId: string, profileData: Partial<CreateProfileInput>) {
    return prisma.userProfile.update({
      where: { userId },
      data: profileData
    });
  }

  public async getUsersByFilters(filters: {
    ageRange?: { min: number; max: number };
    gender?: string[];
    maxDistance?: number;
    location?: { latitude: number; longitude: number };
  }, limit: number = 10, offset: number = 0) {
    const where: any = {};

    // Age filter
    if (filters.ageRange) {
      where.age = {
        gte: filters.ageRange.min,
        lte: filters.ageRange.max,
      };
    }

    // Gender filter
    if (filters.gender && filters.gender.length > 0) {
      where.gender = {
        in: filters.gender
      };
    }

    // Location filter (simplified - using bounding box)
    if (filters.location && filters.maxDistance) {
      const lat = filters.location.latitude;
      const lng = filters.location.longitude;
      const distance = filters.maxDistance;
      
      // Simple approximation: 1 degree ≈ 111 km
      const degreeRange = distance / 111;
      
      where.latitude = {
        gte: lat - degreeRange,
        lte: lat + degreeRange,
      };
      
      where.longitude = {
        gte: lng - degreeRange,
        lte: lng + degreeRange,
      };
    }

    const users = await prisma.userProfile.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            email: true
          }
        },
        photos: true
      },
      skip: offset,
      take: limit
    });

    const total = await this.getUsersCount(filters);

    return { users, total };
  }

  public async getUsersCount(filters: any) {
    const where: any = {};

    if (filters.ageRange) {
      where.age = {
        gte: filters.ageRange.min,
        lte: filters.ageRange.max,
      };
    }

    if (filters.gender && filters.gender.length > 0) {
      where.gender = {
        in: filters.gender
      };
    }

    if (filters.location && filters.maxDistance) {
      const lat = filters.location.latitude;
      const lng = filters.location.longitude;
      const distance = filters.maxDistance;
      
      const degreeRange = distance / 111;
      
      where.latitude = {
        gte: lat - degreeRange,
        lte: lat + degreeRange,
      };
      
      where.longitude = {
        gte: lng - degreeRange,
        lte: lng + degreeRange,
      };
    }

    return prisma.userProfile.count({ where });
  }

  public async searchUsers(searchTerm: string, limit: number = 10, offset: number = 0) {
    const where: any = {
      OR: [
        {
          name: {
            contains: searchTerm,
            mode: 'insensitive'
          }
        },
        {
          bio: {
            contains: searchTerm,
            mode: 'insensitive'
          }
        },
        {
          location: {
            contains: searchTerm,
            mode: 'insensitive'
          }
        }
      ]
    };

    const users = await prisma.userProfile.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            email: true
          }
        },
        photos: true
      },
      skip: offset,
      take: limit
    });

    const total = await prisma.userProfile.count({ where });

    return { users, total };
  }

  public async deleteUser(userId: string) {
    return prisma.user.delete({
      where: { id: userId }
    });
  }

  public async updateUserEmail(userId: string, email: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { email }
    });
  }

  public async updateUserPassword(userId: string, password: string) {
    const hashedPassword = await this.authService.hashPassword(password);
    
    return prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword }
    });
  }

  public async getUserProfile(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: {
          include: {
            photos: true
          }
        },
        voiceProfile: true
      }
    });
  }

  public async updateUserPreferences(userId: string, preferences: any) {
    return prisma.userProfile.update({
      where: { userId },
      data: {
        preferences: preferences
      }
    });
  }

  public async getPotentialUsers(
    userId: string, 
    page: number, 
    limit: number
  ) {
    const offset = (page - 1) * limit;
    
    // Get users that the current user hasn't swiped on yet
    // For now, just exclude self from results
    const excludedUserIds = [userId];
    
    const users = await prisma.userProfile.findMany({
      where: {
        userId: {
          notIn: excludedUserIds
        }
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            createdAt: true
          }
        },
        photos: true
      },
      skip: offset,
      take: limit,
      orderBy: {
        createdAt: 'desc'
      }
    });
    
    const total = await prisma.userProfile.count({
      where: {
        userId: {
          notIn: excludedUserIds
        }
      }
    });
    
    return { users, total };
  }

  public async searchUsersWithFilters(
    userId: string,
    filters: any,
    page: number,
    limit: number
  ) {
    const offset = (page - 1) * limit;
    
    const where: any = {};
    
    // Apply search filters
    if (filters.query) {
      where.OR = [
        { name: { contains: filters.query, mode: 'insensitive' } },
        { bio: { contains: filters.query, mode: 'insensitive' } }
      ];
    }
    
    if (filters.ageRange) {
      where.age = {
        gte: filters.ageRange.min,
        lte: filters.ageRange.max
      };
    }
    
    if (filters.maxDistance) {
      // This would need implementation with proper distance calculation
      // For now, using a simple approach
    }
    
    // Exclude self from search
    where.userId = { notIn: [userId] };
    
    const users = await prisma.userProfile.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            createdAt: true
          }
        },
        photos: true
      },
      skip: offset,
      take: limit,
      orderBy: {
        createdAt: 'desc'
      }
    });
    
    const total = await prisma.userProfile.count({ where });
    
    return { users, total };
  }

  public sanitizeUserData(user: any, currentUserId: string) {
    const sanitized = { ...user };
    
    // Remove sensitive information
    delete sanitized.password;
    delete sanitized.emailVerified;
    delete sanitized.lastLogin;
    
    // Remove email if viewing other user's profile
    if (user.id !== currentUserId) {
      delete sanitized.email;
    }
    
    return sanitized;
  }
}
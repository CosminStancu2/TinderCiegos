import { 
  User, 
  UserProfile, 
  VoiceProfile, 
  Match, 
  Message, 
  ProfilePhoto,
  Notification,
  Gender,
  MatchStatus,
  MessageType
} from '@prisma/client';

// Export Prisma types
export type {
  User,
  UserProfile,
  VoiceProfile,
  Match,
  Message,
  ProfilePhoto,
  Notification,
  Gender,
  MatchStatus,
  MessageType
};

// Input types for API
export interface CreateUserInput {
  email: string;
  password: string;
}

export interface CreateProfileInput {
  userId: string;
  name: string;
  age: number;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  preferences: {
    ageRange: {
      min: number;
      max: number;
    };
    maxDistance: number;
    interestedIn: Gender[];
  };
  bio?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
}

export interface CreateVoiceProfileInput {
  userId: string;
  audioData: Buffer;
  voicePrint: string;
}

export interface CreateMatchInput {
  user1Id: string;
  user2Id: string;
  voiceCompatibilityScore?: number;
}

export interface CreateMessageInput {
  matchId: string;
  senderId: string;
  content: string;
  messageType: 'TEXT' | 'VOICE';
  voiceData?: Buffer;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: {
    id: string;
    email: string;
    profile?: UserProfile;
  };
  accessToken: string;
  refreshToken: string;
}

export interface UserProfileWithPhotos extends UserProfile {
  photos: ProfilePhoto[];
  voiceProfile?: VoiceProfile;
}

export interface MatchWithProfiles extends Match {
  user1: {
    id: string;
    email: string;
    profile: UserProfile | null;
  };
  user2: {
    id: string;
    email: string;
    profile: UserProfile | null;
  };
}

export interface MessageWithSender extends Message {
  sender: {
    id: string;
    email: string;
    profile: UserProfile | null;
  };
}

// Legacy types for compatibility
import { Request } from 'express';
export interface AuthRequest extends Request {
  user?: User;
  file?: Express.Multer.File;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  accessibility: {
    screenReader: string;
    voiceInstructions?: string;
  };
  metadata?: {
    timestamp: string;
    version: string;
    requestId: string;
  };
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface SearchFilters {
  ageRange?: {
    min: number;
    max: number;
  };
  gender?: Gender[];
  maxDistance?: number;
  location?: {
    latitude: number;
    longitude: number;
  };
}
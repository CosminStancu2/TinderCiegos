import { prisma } from '../lib/prisma';

class Database {
  private static instance: Database;

  private constructor() {}

  public static getInstance(): Database {
    if (!Database.instance) {
      Database.instance = new Database();
    }
    return Database.instance;
  }

  public getPrisma(): any {
    return prisma;
  }

  public async connect(): Promise<void> {
    try {
      if (process.env.SKIP_DB === 'true') {
        console.log('Database connection skipped (development mode)');
        return;
      }

      await prisma.$connect();
      console.log('Connected to MySQL database via Prisma');
    } catch (error) {
      console.error('Database connection failed:', error);
      if (process.env.SKIP_DB !== 'true') {
        throw error;
      }
    }
  }

  public async disconnect(): Promise<void> {
    await prisma.$disconnect();
  }

  // Legacy methods for compatibility during transition
  public getPool(): any {
    console.warn('getPool() is deprecated. Use getPrisma() instead.');
    return prisma;
  }
}

export const database = Database.getInstance();
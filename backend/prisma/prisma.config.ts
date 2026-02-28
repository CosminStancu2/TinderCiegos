import type { PrismaConfig } from '@prisma/client';

const databaseUrl = process.env.DATABASE_URL || 'mysql://root:password@localhost:3306/tinderciegos';

export default {
  adapter: {
    kind: 'datasource',
    type: 'mysql',
    url: databaseUrl
  }
} satisfies PrismaConfig;
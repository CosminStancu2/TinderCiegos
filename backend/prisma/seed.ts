import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Start seeding...');

  // Create demo user
  const demoEmail = 'demo@tinderciegos.com';
  const demoPassword = 'DemoPass123';
  
  const existingUser = await prisma.user.findUnique({
    where: { email: demoEmail }
  });

  if (!existingUser) {
    const hashedPassword = await bcrypt.hash(demoPassword, 12);
    
    const user = await prisma.user.create({
      data: {
        email: demoEmail,
        password: hashedPassword,
        profile: {
          create: {
            name: 'Usuario Demo',
            age: 25,
            gender: 'OTHER',
            bio: 'Usuario de demostración para TinderCiegos - app de citas accesible para personas invidentes.',
            preferences: {
              ageRange: { min: 18, max: 35 },
              maxDistance: 50,
              interestedIn: ['MALE', 'FEMALE', 'OTHER']
            },
            location: 'Madrid, España',
            latitude: 40.4168,
            longitude: -3.7038,
            photos: {
              create: {
                photoUrl: 'https://picsum.photos/seed/demo-user/400/400.jpg',
                isMain: true
              }
            }
          }
        }
      }
    });

    console.log('Created demo user:', user.email);
  }

  // Create another demo user for matching
  const demoEmail2 = 'match@tinderciegos.com';
  const existingUser2 = await prisma.user.findUnique({
    where: { email: demoEmail2 }
  });

  if (!existingUser2) {
    const hashedPassword2 = await bcrypt.hash(demoPassword, 12);
    
    const user2 = await prisma.user.create({
      data: {
        email: demoEmail2,
        password: hashedPassword2,
        profile: {
          create: {
            name: 'Usuario Match',
            age: 28,
            gender: 'FEMALE',
            bio: 'Otro usuario de demostración para probar el sistema de matching.',
            preferences: {
              ageRange: { min: 20, max: 40 },
              maxDistance: 100,
              interestedIn: ['MALE', 'OTHER']
            },
            location: 'Barcelona, España',
            latitude: 41.3851,
            longitude: 2.1734,
            photos: {
              create: {
                photoUrl: 'https://picsum.photos/seed/match-user/400/400.jpg',
                isMain: true
              }
            }
          }
        }
      }
    });

    console.log('Created demo match user:', user2.email);
  }

  console.log('Seeding finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
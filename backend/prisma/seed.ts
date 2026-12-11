import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seed(): Promise<void> {
  const adminPasswordHash = await bcrypt.hash('Admin123!', 10);
  const userPasswordHash = await bcrypt.hash('User123!', 10);

  await prisma.user.upsert({
    where: { email: 'admin@incubyte.co' },
    update: {},
    create: {
      name: 'Event Admin',
      email: 'admin@incubyte.co',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'user@incubyte.co' },
    update: {},
    create: {
      name: 'Alex Craft',
      email: 'user@incubyte.co',
      passwordHash: userPasswordHash,
      role: 'USER',
    },
  });

  const daysFromNow = (days: number): Date => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(19, 0, 0, 0);
    return d;
  };

  const sampleEvents = [
    {
      eventCode: 'CON-2026-01',
      name: 'Midnight Symphony & Lights',
      venue: 'Grand Opera Hall, Mumbai',
      category: 'concert',
      dateTime: daysFromNow(5),
      ticketPrice: 79.99,
      seatsAvailable: 120,
    },
    {
      eventCode: 'CONF-2026-02',
      name: 'Software Craftsmanship Summit',
      venue: 'Tech Park Convention Center, Ahmedabad',
      category: 'conference',
      dateTime: daysFromNow(10),
      ticketPrice: 149.0,
      seatsAvailable: 250,
    },
    {
      eventCode: 'SPT-2026-03',
      name: 'Champions League T20 Final',
      venue: 'Narendra Modi Stadium, Ahmedabad',
      category: 'sports',
      dateTime: daysFromNow(14),
      ticketPrice: 95.0,
      seatsAvailable: 500,
    },
    {
      eventCode: 'THT-2026-04',
      name: 'Hamlet: Modern Reimagining',
      venue: 'Prithvi Theatre, Mumbai',
      category: 'theatre',
      dateTime: daysFromNow(3),
      ticketPrice: 45.0,
      seatsAvailable: 0,
    },
    {
      eventCode: 'CON-2026-05',
      name: 'Indie Acoustic Sunset',
      venue: 'Phoenix Courtyard, Pune',
      category: 'concert',
      dateTime: daysFromNow(21),
      ticketPrice: 35.0,
      seatsAvailable: 80,
    },
    {
      eventCode: 'CONF-2026-06',
      name: 'AI & TDD Engineering Forum',
      venue: 'Innovation Hub, Bengaluru',
      category: 'conference',
      dateTime: daysFromNow(30),
      ticketPrice: 199.0,
      seatsAvailable: 150,
    },
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }

  console.log('Seed completed: demo users and upcoming events ready.');
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { execSync } from 'child_process';
import path from 'path';
import { resetDatabase, testPrisma } from './helpers/testDb';
import { createApp } from '../src/app';

const app = createApp(testPrisma);

const futureDate = (daysFromNow: number): string => {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return date.toISOString();
};

const pastDate = (daysAgo: number): string => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString();
};

describe('Events API (/api/events)', () => {
  let adminToken: string;
  let userToken: string;

  beforeAll(() => {
    const backendRoot = path.resolve(__dirname, '..');
    execSync('npx prisma db push --skip-generate', {
      cwd: backendRoot,
      env: { ...process.env, DATABASE_URL: process.env.DATABASE_URL },
      stdio: 'pipe',
    });
  });

  beforeEach(async () => {
    await resetDatabase();

    const adminRes = await request(app).post('/api/auth/register').send({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'Password123!',
      role: 'ADMIN',
    });
    adminToken = adminRes.body.token;

    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Regular User',
      email: 'user@example.com',
      password: 'Password123!',
      role: 'USER',
    });
    userToken = userRes.body.token;
  });

  afterAll(async () => {
    await testPrisma.$disconnect();
  });

  describe('POST /api/events', () => {
    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app).post('/api/events').send({});
      expect(res.status).toBe(401);
    });

    it('rejects non-admin users with 403', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'CON-001',
          name: 'Rock Night',
          venue: 'Arena',
          category: 'concert',
          dateTime: futureDate(10),
          ticketPrice: 50,
          seatsAvailable: 100,
        });

      expect(res.status).toBe(403);
    });

    it('allows admin to create a new event', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CON-001',
          name: 'Rock Night',
          venue: 'Grand Arena',
          category: 'concert',
          dateTime: futureDate(10),
          ticketPrice: 50,
          seatsAvailable: 100,
        });

      expect(res.status).toBe(201);
      expect(res.body.eventCode).toBe('CON-001');
      expect(res.body.seatsAvailable).toBe(100);
    });

    it('rejects duplicate eventCode with 409', async () => {
      const payload = {
        eventCode: 'CON-001',
        name: 'Rock Night',
        venue: 'Grand Arena',
        category: 'concert',
        dateTime: futureDate(10),
        ticketPrice: 50,
        seatsAvailable: 100,
      };

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      const dupRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, name: 'Another Concert' });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error).toMatch(/event code/i);
    });
  });

  describe('GET /api/events', () => {
    it('returns only upcoming events and excludes past events', async () => {
      await testPrisma.event.createMany({
        data: [
          {
            eventCode: 'PAST-01',
            name: 'Past Show',
            venue: 'Old Hall',
            category: 'theatre',
            dateTime: new Date(pastDate(2)),
            ticketPrice: 30,
            seatsAvailable: 20,
          },
          {
            eventCode: 'UP-01',
            name: 'Future Tech Conf',
            venue: 'Tech Center',
            category: 'conference',
            dateTime: new Date(futureDate(5)),
            ticketPrice: 120,
            seatsAvailable: 200,
          },
        ],
      });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].eventCode).toBe('UP-01');
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await testPrisma.event.createMany({
        data: [
          {
            eventCode: 'S-1',
            name: 'Jazz Festival',
            venue: 'Blue Note',
            category: 'concert',
            dateTime: new Date(futureDate(5)),
            ticketPrice: 40,
            seatsAvailable: 50,
          },
          {
            eventCode: 'S-2',
            name: 'AI Summit',
            venue: 'Convention Center',
            category: 'conference',
            dateTime: new Date(futureDate(15)),
            ticketPrice: 150,
            seatsAvailable: 300,
          },
          {
            eventCode: 'S-3',
            name: 'Champions Final',
            venue: 'National Stadium',
            category: 'sports',
            dateTime: new Date(futureDate(25)),
            ticketPrice: 90,
            seatsAvailable: 500,
          },
        ],
      });
    });

    it('filters by category and price range', async () => {
      const res = await request(app)
        .get('/api/events/search?category=concert&maxPrice=60')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].eventCode).toBe('S-1');
    });

    it('filters by name and venue', async () => {
      const res = await request(app)
        .get('/api/events/search?name=Summit&venue=Convention')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].eventCode).toBe('S-2');
    });

    it('filters by date range', async () => {
      const start = futureDate(10);
      const end = futureDate(20);
      const res = await request(app)
        .get(`/api/events/search?startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].eventCode).toBe('S-2');
    });
  });

  describe('PUT /api/events/:id and DELETE /api/events/:id', () => {
    it('allows admin to update an event and rejects duplicate eventCode', async () => {
      const e1 = await testPrisma.event.create({
        data: {
          eventCode: 'EV-1',
          name: 'Event One',
          venue: 'Hall A',
          category: 'sports',
          dateTime: new Date(futureDate(5)),
          ticketPrice: 25,
          seatsAvailable: 40,
        },
      });
      await testPrisma.event.create({
        data: {
          eventCode: 'EV-2',
          name: 'Event Two',
          venue: 'Hall B',
          category: 'theatre',
          dateTime: new Date(futureDate(6)),
          ticketPrice: 35,
          seatsAvailable: 60,
        },
      });

      const dupRes = await request(app)
        .put(`/api/events/${e1.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EV-2' });
      expect(dupRes.status).toBe(409);

      const updateRes = await request(app)
        .put(`/api/events/${e1.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Event One Updated', ticketPrice: 30 });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.name).toBe('Event One Updated');
      expect(updateRes.body.ticketPrice).toBe(30);
    });

    it('allows admin to delete an event', async () => {
      const e1 = await testPrisma.event.create({
        data: {
          eventCode: 'DEL-1',
          name: 'To Delete',
          venue: 'Hall C',
          category: 'concert',
          dateTime: new Date(futureDate(5)),
          ticketPrice: 20,
          seatsAvailable: 10,
        },
      });

      const delRes = await request(app)
        .delete(`/api/events/${e1.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);

      const listRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listRes.body).toHaveLength(0);
    });
  });
});

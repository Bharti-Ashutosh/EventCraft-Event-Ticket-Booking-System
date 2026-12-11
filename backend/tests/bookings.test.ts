import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { execSync } from 'child_process';
import path from 'path';
import { resetDatabase, testPrisma } from './helpers/testDb';
import { createApp } from '../src/app';

const app = createApp(testPrisma);

const futureDate = (daysFromNow: number): Date => {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return date;
};

const pastDate = (daysAgo: number): Date => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date;
};

describe('Bookings & Seat Management API', () => {
  let adminToken: string;
  let userToken: string;
  let otherUserToken: string;
  let upcomingEventId: string;
  let pastEventId: string;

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
      name: 'Admin',
      email: 'admin@example.com',
      password: 'Password123!',
      role: 'ADMIN',
    });
    adminToken = adminRes.body.token;

    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });
    userToken = userRes.body.token;

    const otherRes = await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123!',
    });
    otherUserToken = otherRes.body.token;

    const upcoming = await testPrisma.event.create({
      data: {
        eventCode: 'BK-001',
        name: 'Symphony Gala',
        venue: 'City Hall',
        category: 'concert',
        dateTime: futureDate(7),
        ticketPrice: 75,
        seatsAvailable: 10,
      },
    });
    upcomingEventId = upcoming.id;

    const past = await testPrisma.event.create({
      data: {
        eventCode: 'BK-PAST',
        name: 'Yesterday Show',
        venue: 'Old Theater',
        category: 'theatre',
        dateTime: pastDate(1),
        ticketPrice: 50,
        seatsAvailable: 10,
      },
    });
    pastEventId = past.id;
  });

  afterAll(async () => {
    await testPrisma.$disconnect();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates totalPrice, stores confirmed booking, and decrements seatsAvailable', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.tickets).toBe(3);
      expect(res.body.totalPrice).toBe(225);
      expect(res.body.status).toBe('confirmed');
      expect(res.body.bookedAt).toBeDefined();

      const updatedEvent = await testPrisma.event.findUnique({ where: { id: upcomingEventId } });
      expect(updatedEvent?.seatsAvailable).toBe(7);
    });

    it('rejects non-integer, zero, or negative ticket counts without changing seats', async () => {
      for (const invalidTickets of [0, -2, 1.5, 'two']) {
        const res = await request(app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: invalidTickets });

        expect(res.status).toBe(400);
      }

      const event = await testPrisma.event.findUnique({ where: { id: upcomingEventId } });
      expect(event?.seatsAvailable).toBe(10);
    });

    it('rejects booking more tickets than seatsAvailable without changing seats', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 11 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/seats/i);

      const event = await testPrisma.event.findUnique({ where: { id: upcomingEventId } });
      expect(event?.seatsAvailable).toBe(10);
    });

    it('rejects booking a past event', async () => {
      const res = await request(app)
        .post(`/api/events/${pastEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|started/i);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows admin to add seats to an event', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(60);
    });

    it('rejects non-admin users with 403', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(403);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the logged-in user bookings with event details', async () => {
      await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ tickets: 1 });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].tickets).toBe(2);
      expect(res.body[0].event.eventCode).toBe('BK-001');
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels a booking, restores seatsAvailable, and rejects cancelling twice', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });

      const bookingId = bookRes.body.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.status).toBe('cancelled');

      const event = await testPrisma.event.findUnique({ where: { id: upcomingEventId } });
      expect(event?.seatsAvailable).toBe(10);

      const secondCancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(secondCancelRes.status).toBe(400);
      expect(secondCancelRes.body.error).toMatch(/already cancelled/i);
    });

    it('prevents another user from cancelling someone else booking with 403', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);

      expect(cancelRes.status).toBe(403);
    });

    it('prevents cancelling a booking after the event has started', async () => {
      const user = await testPrisma.user.findUnique({ where: { email: 'alice@example.com' } });
      const pastBooking = await testPrisma.booking.create({
        data: {
          userId: user!.id,
          eventId: pastEventId,
          tickets: 2,
          totalPrice: 100,
          status: 'confirmed',
        },
      });

      const cancelRes = await request(app)
        .post(`/api/bookings/${pastBooking.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toMatch(/started|past/i);
    });
  });
});

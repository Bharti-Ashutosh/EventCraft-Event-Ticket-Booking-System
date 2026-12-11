import express, { Express } from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from './lib/prisma';
import { PrismaUserRepository } from './repositories/UserRepository';
import { PrismaEventRepository } from './repositories/EventRepository';
import { AuthService } from './services/AuthService';
import { EventService } from './services/EventService';
import { AuthController } from './controllers/AuthController';
import { EventController } from './controllers/EventController';
import { createAuthRouter } from './routes/authRoutes';
import { createEventRouter } from './routes/eventRoutes';
import { createAuthMiddleware } from './middleware/authMiddleware';
import { errorHandler } from './middleware/errorHandler';

/**
 * Composes the Express application with injected dependencies for testability.
 */
export function createApp(prismaClient: PrismaClient = defaultPrisma): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  const userRepository = new PrismaUserRepository(prismaClient);
  const eventRepository = new PrismaEventRepository(prismaClient);

  const authService = new AuthService(userRepository);
  const eventService = new EventService(eventRepository);

  const authController = new AuthController(authService);
  const eventController = new EventController(eventService);

  const authenticate = createAuthMiddleware(authService);

  app.use('/api/auth', createAuthRouter(authController));
  app.use('/api/events', createEventRouter(eventController, authenticate));

  app.use(errorHandler);

  return app;
}

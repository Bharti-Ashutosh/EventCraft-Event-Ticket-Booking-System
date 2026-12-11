import express, { Express } from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from './lib/prisma';
import { PrismaUserRepository } from './repositories/UserRepository';
import { AuthService } from './services/AuthService';
import { AuthController } from './controllers/AuthController';
import { createAuthRouter } from './routes/authRoutes';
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
  const authService = new AuthService(userRepository);
  const authController = new AuthController(authService);

  app.use('/api/auth', createAuthRouter(authController));

  app.use(errorHandler);

  return app;
}

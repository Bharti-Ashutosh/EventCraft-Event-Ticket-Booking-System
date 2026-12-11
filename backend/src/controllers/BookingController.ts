import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { BookingService } from '../services/BookingService';
import { UnauthorizedError, ValidationError } from '../domain/errors';
import { AuthenticatedRequest } from '../types';

const bookTicketsSchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'Tickets must be a number' })
    .int('Tickets must be a whole number')
    .min(1, 'At least 1 ticket must be booked'),
});

const addSeatsSchema = z.object({
  seats: z
    .number({ invalid_type_error: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .min(1, 'At least 1 seat must be added'),
});

/**
 * HTTP controller for booking and seat management endpoints.
 */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) throw new UnauthorizedError();
      const parsed = bookTicketsSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError(parsed.error.errors.map((e) => e.message).join(', '));
      }
      const booking = await this.bookingService.bookTickets(
        req.user.userId,
        String(req.params.id),
        parsed.data.tickets
      );
      res.status(201).json(booking);
    } catch (error) {
      next(error);
    }
  };

  addSeats = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = addSeatsSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError(parsed.error.errors.map((e) => e.message).join(', '));
      }
      const event = await this.bookingService.addSeats(
        String(req.params.id),
        parsed.data.seats
      );
      res.status(200).json(event);
    } catch (error) {
      next(error);
    }
  };

  getMyBookings = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user) throw new UnauthorizedError();
      const bookings = await this.bookingService.getMyBookings(req.user.userId);
      res.status(200).json(bookings);
    } catch (error) {
      next(error);
    }
  };

  cancel = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) throw new UnauthorizedError();
      const booking = await this.bookingService.cancelBooking(
        String(req.params.id),
        req.user.userId
      );
      res.status(200).json(booking);
    } catch (error) {
      next(error);
    }
  };
}

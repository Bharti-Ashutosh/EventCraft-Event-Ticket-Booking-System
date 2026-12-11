import { Event } from '@prisma/client';
import { BookingWithEvent, IBookingRepository } from '../repositories/BookingRepository';
import { ValidationError } from '../domain/errors';

/**
 * Encapsulates ticket booking, seat replenishment, and cancellation rules.
 */
export class BookingService {
  constructor(private readonly bookingRepository: IBookingRepository) {}

  async bookTickets(userId: string, eventId: string, tickets: number): Promise<BookingWithEvent> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new ValidationError('Number of tickets must be a whole number of at least 1');
    }
    return this.bookingRepository.bookTicketsAtomically(userId, eventId, tickets);
  }

  async addSeats(eventId: string, seats: number): Promise<Event> {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new ValidationError('Seats to add must be a whole number of at least 1');
    }
    return this.bookingRepository.addSeats(eventId, seats);
  }

  async getMyBookings(userId: string): Promise<BookingWithEvent[]> {
    return this.bookingRepository.findByUserId(userId);
  }

  async cancelBooking(bookingId: string, userId: string): Promise<BookingWithEvent> {
    return this.bookingRepository.cancelBookingAtomically(bookingId, userId);
  }
}

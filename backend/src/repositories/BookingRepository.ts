import { Booking, Event, PrismaClient } from '@prisma/client';
import { ForbiddenError, NotFoundError, ValidationError } from '../domain/errors';

export type BookingWithEvent = Booking & { event: Event };

export interface IBookingRepository {
  findByUserId(userId: string): Promise<BookingWithEvent[]>;
  bookTicketsAtomically(userId: string, eventId: string, tickets: number): Promise<BookingWithEvent>;
  addSeats(eventId: string, seats: number): Promise<Event>;
  cancelBookingAtomically(bookingId: string, userId: string): Promise<BookingWithEvent>;
}

/**
 * Prisma-backed booking repository using database transactions to guarantee
 * atomic seat updates and prevent overbooking or double-cancellation.
 */
export class PrismaBookingRepository implements IBookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByUserId(userId: string): Promise<BookingWithEvent[]> {
    return this.prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
  }

  async bookTicketsAtomically(
    userId: string,
    eventId: string,
    tickets: number
  ): Promise<BookingWithEvent> {
    return this.prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      if (event.dateTime <= new Date()) {
        throw new ValidationError('Cannot book tickets for a past or already started event');
      }

      // Atomic conditional decrement prevents concurrent overbooking
      const updated = await tx.event.updateMany({
        where: {
          id: eventId,
          seatsAvailable: { gte: tickets },
        },
        data: {
          seatsAvailable: { decrement: tickets },
        },
      });

      if (updated.count === 0) {
        throw new ValidationError(
          `Not enough seats available. Requested ${tickets}, available ${event.seatsAvailable}`
        );
      }

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice: Number((event.ticketPrice * tickets).toFixed(2)),
          status: 'confirmed',
        },
        include: { event: true },
      });
    });
  }

  async addSeats(eventId: string, seats: number): Promise<Event> {
    const existing = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    return this.prisma.event.update({
      where: { id: eventId },
      data: { seatsAvailable: { increment: seats } },
    });
  }

  async cancelBookingAtomically(bookingId: string, userId: string): Promise<BookingWithEvent> {
    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      if (booking.userId !== userId) {
        throw new ForbiddenError('You can only cancel your own bookings');
      }

      if (booking.status === 'cancelled') {
        throw new ValidationError('Booking is already cancelled');
      }

      if (booking.event.dateTime <= new Date()) {
        throw new ValidationError('Cannot cancel a booking after the event has started');
      }

      const cancelledUpdate = await tx.booking.updateMany({
        where: { id: bookingId, status: 'confirmed' },
        data: { status: 'cancelled' },
      });

      if (cancelledUpdate.count === 0) {
        throw new ValidationError('Booking is already cancelled');
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });

      return tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: { event: true },
      });
    });
  }
}

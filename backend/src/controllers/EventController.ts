import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { EventService } from '../services/EventService';
import { ValidationError } from '../domain/errors';

const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required'),
  name: z.string().trim().min(1, 'Event name is required'),
  venue: z.string().trim().min(1, 'Venue is required'),
  category: z.string().trim().min(1, 'Category is required'),
  dateTime: z.coerce.date({ invalid_type_error: 'Valid dateTime is required' }),
  ticketPrice: z.coerce.number().min(0, 'Ticket price must be non-negative'),
  seatsAvailable: z.coerce.number().int().min(0, 'Seats available must be a non-negative integer'),
});

const updateEventSchema = createEventSchema.partial();

/**
 * HTTP controller for event management and search endpoints.
 */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = createEventSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError(parsed.error.errors.map((e) => e.message).join(', '));
      }
      const event = await this.eventService.createEvent(parsed.data);
      res.status(201).json(event);
    } catch (error) {
      next(error);
    }
  };

  listUpcoming = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const includePast = req.query.includePast === 'true';
      const events = includePast
        ? await this.eventService.listAllEvents()
        : await this.eventService.listUpcomingEvents();
      res.status(200).json(events);
    } catch (error) {
      next(error);
    }
  };

  search = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { name, venue, category, startDate, endDate, minPrice, maxPrice } = req.query;
      const events = await this.eventService.searchEvents({
        name: typeof name === 'string' && name.trim() ? name.trim() : undefined,
        venue: typeof venue === 'string' && venue.trim() ? venue.trim() : undefined,
        category: typeof category === 'string' && category.trim() ? category.trim() : undefined,
        startDate: typeof startDate === 'string' && startDate ? new Date(startDate) : undefined,
        endDate: typeof endDate === 'string' && endDate ? new Date(endDate) : undefined,
        minPrice: typeof minPrice === 'string' && minPrice !== '' ? Number(minPrice) : undefined,
        maxPrice: typeof maxPrice === 'string' && maxPrice !== '' ? Number(maxPrice) : undefined,
        upcomingOnly: req.query.includePast !== 'true',
      });
      res.status(200).json(events);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = updateEventSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError(parsed.error.errors.map((e) => e.message).join(', '));
      }
      const event = await this.eventService.updateEvent(String(req.params.id), parsed.data);
      res.status(200).json(event);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.eventService.deleteEvent(String(req.params.id));
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (error) {
      next(error);
    }
  };
}

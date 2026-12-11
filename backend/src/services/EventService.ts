import { Event } from '@prisma/client';
import {
  CreateEventData,
  EventSearchFilters,
  IEventRepository,
  UpdateEventData,
} from '../repositories/EventRepository';
import { ConflictError, NotFoundError } from '../domain/errors';

/**
 * Encapsulates business rules for event management and discovery.
 */
export class EventService {
  constructor(private readonly eventRepository: IEventRepository) {}

  async createEvent(data: CreateEventData): Promise<Event> {
    const normalizedCode = data.eventCode.trim().toUpperCase();
    const existing = await this.eventRepository.findByCode(normalizedCode);
    if (existing) {
      throw new ConflictError(`Event code '${normalizedCode}' already exists`);
    }

    return this.eventRepository.create({
      ...data,
      eventCode: normalizedCode,
      name: data.name.trim(),
      venue: data.venue.trim(),
      category: data.category.trim().toLowerCase(),
    });
  }

  async listUpcomingEvents(): Promise<Event[]> {
    return this.eventRepository.findUpcoming(new Date());
  }

  async listAllEvents(): Promise<Event[]> {
    return this.eventRepository.findAll();
  }

  async searchEvents(filters: EventSearchFilters): Promise<Event[]> {
    return this.eventRepository.search(filters, new Date());
  }

  async updateEvent(id: string, data: UpdateEventData): Promise<Event> {
    const existingEvent = await this.eventRepository.findById(id);
    if (!existingEvent) {
      throw new NotFoundError('Event not found');
    }

    const updatePayload: UpdateEventData = { ...data };
    if (data.eventCode !== undefined) {
      const normalizedCode = data.eventCode.trim().toUpperCase();
      const conflict = await this.eventRepository.findByCode(normalizedCode);
      if (conflict && conflict.id !== id) {
        throw new ConflictError(`Event code '${normalizedCode}' already exists`);
      }
      updatePayload.eventCode = normalizedCode;
    }

    if (data.name !== undefined) updatePayload.name = data.name.trim();
    if (data.venue !== undefined) updatePayload.venue = data.venue.trim();
    if (data.category !== undefined) updatePayload.category = data.category.trim().toLowerCase();

    return this.eventRepository.update(id, updatePayload);
  }

  async deleteEvent(id: string): Promise<void> {
    const existingEvent = await this.eventRepository.findById(id);
    if (!existingEvent) {
      throw new NotFoundError('Event not found');
    }
    await this.eventRepository.delete(id);
  }
}

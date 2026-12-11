import { Event, Prisma, PrismaClient } from '@prisma/client';

export interface CreateEventData {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventData {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: Date;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: Date;
  endDate?: Date;
  minPrice?: number;
  maxPrice?: number;
  upcomingOnly?: boolean;
}

export interface IEventRepository {
  findById(id: string): Promise<Event | null>;
  findByCode(eventCode: string): Promise<Event | null>;
  findUpcoming(now: Date): Promise<Event[]>;
  findAll(): Promise<Event[]>;
  search(filters: EventSearchFilters, now: Date): Promise<Event[]>;
  create(data: CreateEventData): Promise<Event>;
  update(id: string, data: UpdateEventData): Promise<Event>;
  delete(id: string): Promise<void>;
}

/**
 * Prisma-backed implementation of IEventRepository.
 */
export class PrismaEventRepository implements IEventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<Event | null> {
    return this.prisma.event.findUnique({ where: { id } });
  }

  async findByCode(eventCode: string): Promise<Event | null> {
    return this.prisma.event.findUnique({ where: { eventCode } });
  }

  async findUpcoming(now: Date): Promise<Event[]> {
    return this.prisma.event.findMany({
      where: { dateTime: { gt: now } },
      orderBy: { dateTime: 'asc' },
    });
  }

  async findAll(): Promise<Event[]> {
    return this.prisma.event.findMany({
      orderBy: { dateTime: 'asc' },
    });
  }

  async search(filters: EventSearchFilters, now: Date): Promise<Event[]> {
    const where: Prisma.EventWhereInput = {};

    if (filters.name) {
      where.name = { contains: filters.name };
    }
    if (filters.venue) {
      where.venue = { contains: filters.venue };
    }
    if (filters.category) {
      where.category = { contains: filters.category };
    }

    const dateFilter: Prisma.DateTimeFilter = {};
    if (filters.upcomingOnly) {
      dateFilter.gt = now;
    }
    if (filters.startDate) {
      dateFilter.gte = filters.startDate;
    }
    if (filters.endDate) {
      dateFilter.lte = filters.endDate;
    }
    if (Object.keys(dateFilter).length > 0) {
      where.dateTime = dateFilter;
    }

    const priceFilter: Prisma.FloatFilter = {};
    if (filters.minPrice !== undefined) {
      priceFilter.gte = filters.minPrice;
    }
    if (filters.maxPrice !== undefined) {
      priceFilter.lte = filters.maxPrice;
    }
    if (Object.keys(priceFilter).length > 0) {
      where.ticketPrice = priceFilter;
    }

    return this.prisma.event.findMany({
      where,
      orderBy: { dateTime: 'asc' },
    });
  }

  async create(data: CreateEventData): Promise<Event> {
    return this.prisma.event.create({ data });
  }

  async update(id: string, data: UpdateEventData): Promise<Event> {
    return this.prisma.event.update({ where: { id }, data });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.event.delete({ where: { id } });
  }
}

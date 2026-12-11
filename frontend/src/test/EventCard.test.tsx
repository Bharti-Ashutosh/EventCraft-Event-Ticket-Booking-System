import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { EventCard } from '../components/EventCard';
import { EventItem } from '../types';

const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => {
  const future = new Date();
  future.setDate(future.getDate() + 5);
  return {
    id: 'evt-1',
    eventCode: 'CON-101',
    name: 'Indie Rock Night',
    venue: 'Main Arena',
    category: 'concert',
    dateTime: future.toISOString(),
    ticketPrice: 49.99,
    seatsAvailable: 25,
    ...overrides,
  };
};

describe('EventCard', () => {
  it('enables Book button for upcoming event with available seats', () => {
    const onBookClick = vi.fn();
    const event = makeEvent();
    render(<EventCard event={event} onBookClick={onBookClick} />);

    const button = screen.getByRole('button', { name: /book/i });
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(onBookClick).toHaveBeenCalledWith(event);
  });

  it('disables Book button when event is sold out', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} onBookClick={vi.fn()} />);

    const button = screen.getByRole('button', { name: /sold out/i });
    expect(button).toBeDisabled();
  });

  it('disables Book button when event has already started', () => {
    const past = new Date();
    past.setDate(past.getDate() - 1);
    render(
      <EventCard event={makeEvent({ dateTime: past.toISOString() })} onBookClick={vi.fn()} />
    );

    const button = screen.getByRole('button', { name: /event started/i });
    expect(button).toBeDisabled();
  });
});

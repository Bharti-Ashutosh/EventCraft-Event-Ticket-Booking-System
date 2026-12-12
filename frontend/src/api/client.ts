import { AuthResponse, BookingItem, EventItem, EventSearchParams, UserRole } from '../types';

const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export const api = {
  register: (payload: { name: string; email: string; password: string; role?: UserRole }) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getEvents: (includePast = false) =>
    request<EventItem[]>(`/events${includePast ? '?includePast=true' : ''}`),

  searchEvents: (params: EventSearchParams) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        query.set(key, value);
      }
    });
    const qs = query.toString();
    return request<EventItem[]>(`/events/search${qs ? `?${qs}` : ''}`);
  },

  createEvent: (payload: Omit<EventItem, 'id' | 'createdAt'>) =>
    request<EventItem>('/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateEvent: (id: string, payload: Partial<Omit<EventItem, 'id' | 'createdAt'>>) =>
    request<EventItem>(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteEvent: (id: string) =>
    request<{ message: string }>(`/events/${id}`, {
      method: 'DELETE',
    }),

  bookTickets: (eventId: string, tickets: number) =>
    request<BookingItem>(`/events/${eventId}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    }),

  addSeats: (eventId: string, seats: number) =>
    request<EventItem>(`/events/${eventId}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats }),
    }),

  getMyBookings: () => request<BookingItem[]>('/bookings/me'),

  cancelBooking: (bookingId: string) =>
    request<BookingItem>(`/bookings/${bookingId}/cancel`, {
      method: 'POST',
    }),
};

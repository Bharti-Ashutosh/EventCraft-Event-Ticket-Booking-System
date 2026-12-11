import React, { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, PlusCircle, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { EventItem } from '../types';

interface EventFormState {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: string;
}

const initialForm: EventFormState = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
};

export function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState<EventFormState>(initialForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    try {
      const data = await api.getEvents(true);
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      const payload = {
        eventCode: form.eventCode,
        name: form.name,
        venue: form.venue,
        category: form.category,
        dateTime: new Date(form.dateTime).toISOString(),
        ticketPrice: Number(form.ticketPrice),
        seatsAvailable: Number(form.seatsAvailable),
      };

      if (editingId) {
        await api.updateEvent(editingId, payload);
        setMessage('Event updated successfully.');
      } else {
        await api.createEvent(payload);
        setMessage('Event created successfully.');
      }
      setForm(initialForm);
      setEditingId(null);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event');
    }
  };

  const startEdit = (event: EventItem) => {
    const localDate = new Date(event.dateTime);
    const offsetMs = localDate.getTimezoneOffset() * 60000;
    const localIso = new Date(localDate.getTime() - offsetMs).toISOString().slice(0, 16);

    setEditingId(event.id);
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: localIso,
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
    setError(null);
    setMessage(null);
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setMessage(null);
    try {
      await api.deleteEvent(id);
      setMessage('Event deleted.');
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleAddSeats = async (id: string) => {
    const count = Number(seatsToAdd[id]);
    if (!Number.isInteger(count) || count < 1) {
      setError('Enter a valid whole number of seats to add.');
      return;
    }
    setError(null);
    setMessage(null);
    try {
      await api.addSeats(id, count);
      setSeatsToAdd({ ...seatsToAdd, [id]: '' });
      setMessage(`Added ${count} seats.`);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add seats');
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-white">Admin Event Studio</h1>
        <p className="mt-1 text-sm text-slate-400">
          Create, update, or delete events and replenish seat inventory.
        </p>
      </div>

      {message && (
        <div className="mb-6 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          {message}
        </div>
      )}
      {error && (
        <div className="mb-6 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-white">
            <PlusCircle className="h-5 w-5 text-indigo-400" />
            {editingId ? 'Edit Event' : 'Create New Event'}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <input
              type="text"
              placeholder="Event Code (e.g. CON-2026-10)"
              value={form.eventCode}
              onChange={(e) => setForm({ ...form, eventCode: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              required
            />
            <input
              type="text"
              placeholder="Event Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              required
            />
            <input
              type="text"
              placeholder="Venue"
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              required
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
            <input
              type="datetime-local"
              value={form.dateTime}
              onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Price ($)"
                value={form.ticketPrice}
                onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                required
              />
              <input
                type="number"
                min="0"
                step="1"
                placeholder="Seats"
                value={form.seatsAvailable}
                onChange={(e) => setForm({ ...form, seatsAvailable: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                required
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
              >
                {editingId ? 'Save Changes' : 'Create Event'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setForm(initialForm);
                  }}
                  className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="lg:col-span-2 space-y-4">
          {events.map((event) => (
            <div
              key={event.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-indigo-400">{event.eventCode}</span>
                  <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs capitalize text-slate-300">
                    {event.category}
                  </span>
                </div>
                <h3 className="mt-1 text-base font-bold text-white">{event.name}</h3>
                <p className="text-xs text-slate-400">
                  {event.venue} • {new Date(event.dateTime).toLocaleString()} • $
                  {event.ticketPrice.toFixed(2)} •{' '}
                  <strong className="text-slate-200">{event.seatsAvailable}</strong> seats
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="1"
                    placeholder="+Seats"
                    value={seatsToAdd[event.id] || ''}
                    onChange={(e) => setSeatsToAdd({ ...seatsToAdd, [event.id]: e.target.value })}
                    className="w-20 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddSeats(event.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/20 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-600/30"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => startEdit(event)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(event.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}

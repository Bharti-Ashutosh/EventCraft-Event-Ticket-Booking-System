import { Calendar, MapPin, Ticket, Users } from 'lucide-react';
import { EventItem } from '../types';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
}

const categoryStyles: Record<string, string> = {
  concert: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  conference: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  sports: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  theatre: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
};

export function EventCard({ event, onBookClick }: EventCardProps) {
  const eventDate = new Date(event.dateTime);
  const hasStarted = eventDate <= new Date();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = hasStarted || isSoldOut;

  const badgeStyle =
    categoryStyles[event.category.toLowerCase()] ||
    'bg-slate-700/40 text-slate-300 border-slate-600/40';

  const formattedDate = eventDate.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg transition hover:border-indigo-500/40 hover:bg-slate-900">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeStyle}`}
          >
            {event.category}
          </span>
          <span className="font-mono text-xs text-slate-400">{event.eventCode}</span>
        </div>

        <h3 className="mb-2 text-lg font-bold text-white group-hover:text-indigo-300 transition-colors">
          {event.name}
        </h3>

        <div className="space-y-2 text-sm text-slate-400">
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-400" />
            <span className="truncate">{event.venue}</span>
          </p>
          <p className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-indigo-400" />
            <span>{formattedDate}</span>
          </p>
          <p className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-indigo-400" />
            <span>
              {isSoldOut ? (
                <span className="font-semibold text-rose-400">Sold out</span>
              ) : (
                <span>
                  <strong className="text-slate-200">{event.seatsAvailable}</strong> seats left
                </span>
              )}
            </span>
          </p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
        <div>
          <p className="text-xs text-slate-400">Price per ticket</p>
          <p className="text-xl font-extrabold text-white">${event.ticketPrice.toFixed(2)}</p>
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => onBookClick(event)}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            isDisabled
              ? 'cursor-not-allowed bg-slate-800 text-slate-500'
              : 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25 hover:bg-indigo-500 active:scale-[0.98]'
          }`}
        >
          <Ticket className="h-4 w-4" />
          {hasStarted ? 'Event Started' : isSoldOut ? 'Sold Out' : 'Book'}
        </button>
      </div>
    </article>
  );
}

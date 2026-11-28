import { useMemo, useState } from 'react';

const toDateInputValue = (date) => date.toISOString().slice(0, 10);

const rangesOverlap = (startA, endA, startB, endB) => startA < endB && endA > startB;

// Renter-facing date-range picker for the item detail page. Blocks dates that
// overlap a confirmed/ongoing booking or an owner blackout range; the server
// re-validates on submit regardless, since availability can change between
// page load and submit.
const BookingCalendar = ({ pricePerDay, blockedRanges, onSubmit, submitting }) => {
  const today = useMemo(() => toDateInputValue(new Date()), []);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const parsedBlocked = useMemo(
    () => blockedRanges.map((r) => ({ from: new Date(r.from), to: new Date(r.to) })),
    [blockedRanges]
  );

  const conflict = useMemo(() => {
    if (!startDate || !endDate) return null;
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (end <= start) return 'End date must be after start date';
    const hit = parsedBlocked.some((r) => rangesOverlap(start, end, r.from, r.to));
    return hit ? 'Item is unavailable for part of these dates' : null;
  }, [startDate, endDate, parsedBlocked]);

  const nights = useMemo(() => {
    if (!startDate || !endDate || conflict) return 0;
    return Math.round((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24));
  }, [startDate, endDate, conflict]);

  const canSubmit = startDate && endDate && !conflict && nights > 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSubmit({ startDate, endDate });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-gray-600 mb-1">Start date</label>
          <input
            type="date"
            min={today}
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-600 mb-1">End date</label>
          <input
            type="date"
            min={startDate || today}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>

      {conflict && <p className="text-sm text-red-600">{conflict}</p>}

      {nights > 0 && (
        <p className="text-sm text-gray-600">
          {nights} day{nights > 1 ? 's' : ''} × ₹{pricePerDay} ={' '}
          <span className="font-semibold text-gray-900">₹{nights * pricePerDay}</span>
        </p>
      )}

      <button
        type="submit"
        disabled={!canSubmit || submitting}
        className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white py-2.5 rounded-md font-medium"
      >
        {submitting ? 'Please wait...' : 'Rent Now'}
      </button>
    </form>
  );
};

export default BookingCalendar;

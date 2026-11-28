const MS_PER_DAY = 1000 * 60 * 60 * 24;

// Ranges are half-open [startDate, endDate) — endDate is the checkout day,
// available again for the next renter — same convention most rental/hotel
// booking systems use.
const rangesOverlap = (startA, endA, startB, endB) => startA < endB && endA > startB;

const diffInDays = (start, end) => Math.round((end.getTime() - start.getTime()) / MS_PER_DAY);

// Bookings in these states hold the calendar; a 'pending' request doesn't
// block other pending requests from competing for the same dates — the
// owner picks one to confirm, which then auto-rejects the rest (see
// bookingController.acceptBooking).
const BLOCKING_STATUSES = ['confirmed', 'ongoing'];

// Lazily advances a booking's status based on the current date, since there's
// no background scheduler in this stack. Called whenever bookings are read.
const syncBookingStatus = async (booking) => {
  const now = new Date();
  let changed = false;

  if (booking.status === 'confirmed' && now >= booking.startDate && now < booking.endDate) {
    booking.status = 'ongoing';
    changed = true;
  }
  if ((booking.status === 'confirmed' || booking.status === 'ongoing') && now >= booking.endDate) {
    booking.status = 'completed';
    changed = true;
  }

  if (changed) await booking.save();
  return booking;
};

const syncBookingStatuses = (bookings) => Promise.all(bookings.map(syncBookingStatus));

module.exports = { rangesOverlap, diffInDays, BLOCKING_STATUSES, syncBookingStatus, syncBookingStatuses };

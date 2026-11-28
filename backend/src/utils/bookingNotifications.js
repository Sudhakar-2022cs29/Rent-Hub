const sendEmail = require('./sendEmail');

const formatDate = (d) => new Date(d).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });

// Every notification is best-effort: a failed/unconfigured email must never
// block the booking action that triggered it (sendEmail already logs to the
// console instead of sending when SMTP isn't configured).
const safeSend = (params) => sendEmail(params).catch((error) => console.error('Email notification failed:', error.message));

const notifyBookingRequested = (booking) =>
  safeSend({
    to: booking.owner.email,
    subject: `New booking request for ${booking.item.title}`,
    html: `<p>Hi ${booking.owner.name},</p><p>${booking.renter.name} requested to rent <strong>${booking.item.title}</strong> from ${formatDate(booking.startDate)} to ${formatDate(booking.endDate)}.</p><p>Log in to RentIt to accept or reject this request.</p>`,
  });

const notifyBookingConfirmed = (booking) =>
  safeSend({
    to: booking.renter.email,
    subject: `Your booking for ${booking.item.title} is confirmed`,
    html: `<p>Hi ${booking.renter.name},</p><p>Your booking for <strong>${booking.item.title}</strong> (${formatDate(booking.startDate)} – ${formatDate(booking.endDate)}) has been confirmed by the owner.</p><p>You can now pay to secure it from your dashboard.</p>`,
  });

const notifyBookingRejected = (booking) =>
  safeSend({
    to: booking.renter.email,
    subject: `Your booking request for ${booking.item.title} was declined`,
    html: `<p>Hi ${booking.renter.name},</p><p>Unfortunately your request to rent <strong>${booking.item.title}</strong> was declined by the owner.</p>`,
  });

const notifyBookingCancelled = (booking) =>
  safeSend({
    to: booking.owner.email,
    subject: `Booking for ${booking.item.title} was cancelled`,
    html: `<p>Hi ${booking.owner.name},</p><p>${booking.renter.name} cancelled their booking for <strong>${booking.item.title}</strong> (${formatDate(booking.startDate)} – ${formatDate(booking.endDate)}).</p>`,
  });

module.exports = { notifyBookingRequested, notifyBookingConfirmed, notifyBookingRejected, notifyBookingCancelled };

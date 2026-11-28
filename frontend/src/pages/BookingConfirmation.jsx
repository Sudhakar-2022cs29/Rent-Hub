import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Banknote, CalendarDays, Truck, Store, PackageSearch, Clock } from 'lucide-react';
import api from '../api/axiosInstance';
import BookingStatusBadge from '../components/BookingStatusBadge';
import PaymentStatusBadge from '../components/PaymentStatusBadge';

const formatDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

const BookingConfirmation = () => {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/bookings/${id}`)
      .then(({ data }) => !cancelled && setBooking(data.data.booking))
      .catch((err) => !cancelled && setError(err.response?.data?.message || 'Booking not found'));
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (error) {
    return (
      <div className="max-w-md mx-auto text-center py-20 px-4">
        <PackageSearch size={56} strokeWidth={1.5} className="mx-auto text-gray-300" />
        <h1 className="mt-4 text-2xl font-bold text-gray-900">We couldn't find that booking</h1>
        <p className="mt-2 text-gray-500">{error}</p>
        <Link to="/dashboard?tab=bookings" className="mt-6 inline-flex h-11 items-center px-6 rounded-lg bg-brand-600 text-white font-semibold">
          View my bookings
        </Link>
      </div>
    );
  }

  if (!booking) return <p className="text-center py-20 text-gray-500">Loading your booking...</p>;

  const total = booking.totalPrice + booking.securityDeposit;
  const awaitingOwner = booking.status === 'pending';

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 2xl:px-10 py-8">
      <div className="max-w-2xl mx-auto">
        <div className="text-center">
          <CheckCircle2 size={56} className="mx-auto text-green-600" />
          <h1 className="mt-3 text-2xl md:text-3xl font-bold text-gray-900">Booking placed successfully</h1>
          <p className="mt-2 text-gray-600">
            Booking ID <span className="font-mono font-bold text-gray-900">{booking.bookingRef}</span>
          </p>
        </div>

        {awaitingOwner && (
          <div className="mt-6 flex items-start gap-3 rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
            <Clock size={18} className="shrink-0 mt-0.5" />
            <p>
              <span className="font-semibold">Waiting for {booking.owner?.name} to confirm.</span> You'll get an email once the owner accepts.
              Your booking stays in My Bookings in the meantime.
            </p>
          </div>
        )}

        <div className="mt-6 bg-white border border-gray-200 rounded-2xl p-5 md:p-6">
          <div className="flex gap-4">
            <div className="w-20 h-20 shrink-0 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center overflow-hidden">
              {booking.item?.images?.[0]?.url ? (
                <img src={booking.item.images[0].url} alt="" className="max-w-full max-h-full object-contain" />
              ) : (
                <PackageSearch size={28} className="text-gray-300" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-gray-900">{booking.item?.title}</p>
              <p className="mt-1 text-sm text-gray-600 flex items-center gap-1.5">
                <CalendarDays size={15} /> {formatDate(booking.startDate)} → {formatDate(booking.endDate)} · {booking.numberOfDays} day
                {booking.numberOfDays > 1 ? 's' : ''}
              </p>
              <p className="mt-1 text-sm text-gray-600 flex items-center gap-1.5">
                {booking.fulfillment === 'delivery' ? <Truck size={15} /> : <Store size={15} />}
                {booking.fulfillment === 'delivery' ? `Home delivery to ${booking.deliveryAddress}` : `Pick up from owner in ${booking.item?.location}`}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <BookingStatusBadge status={booking.status} />
                <PaymentStatusBadge status={booking.paymentStatus} bookingStatus={booking.status} />
              </div>
            </div>
          </div>

          <dl className="mt-5 pt-5 border-t border-gray-100 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-600">
                Rent (₹{booking.pricePerDay} × {booking.numberOfDays} day{booking.numberOfDays > 1 ? 's' : ''})
              </dt>
              <dd className="font-medium tabular-nums">₹{booking.totalPrice}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">Refundable deposit</dt>
              <dd className="font-medium tabular-nums">₹{booking.securityDeposit}</dd>
            </div>
            <div className="flex justify-between pt-3 border-t border-gray-100 text-base">
              <dt className="font-bold text-gray-900">Total payable in cash</dt>
              <dd className="font-bold text-gray-900 tabular-nums">₹{total}</dd>
            </div>
          </dl>

          <div className="mt-5 flex items-start gap-3 rounded-xl bg-gray-50 p-4 text-sm">
            <Banknote size={18} className="shrink-0 mt-0.5 text-brand-600" />
            <p className="text-gray-700">
              <span className="font-semibold text-gray-900">Payment method: Cash on Delivery.</span>{' '}
              {booking.paymentStatus === 'paid'
                ? `Payment status: Cash received${booking.cashReceivedAt ? ` on ${formatDate(booking.cashReceivedAt)}` : ''}.`
                : `Payment status: Pending. Pay ₹${total} in cash when your rental item is delivered or collected.`}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to="/dashboard?tab=bookings"
            className="inline-flex items-center justify-center h-12 px-6 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-semibold"
          >
            View My Bookings
          </Link>
          <Link
            to="/browse"
            className="inline-flex items-center justify-center h-12 px-6 rounded-lg border-2 border-gray-300 hover:bg-gray-50 text-gray-800 font-semibold"
          >
            Browse more items
          </Link>
        </div>
      </div>
    </div>
  );
};

export default BookingConfirmation;

import { Package, Phone, Truck, Store, Banknote } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import BookingStatusBadge from '../BookingStatusBadge';
import PaymentStatusBadge from '../PaymentStatusBadge';
import { fetchIncomingBookings, acceptBooking, rejectBooking, markCashReceived } from '../../features/bookings/bookingsSlice';

const formatDate = (d) => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

const CASH_COLLECTABLE = ['confirmed', 'ongoing', 'completed'];

const IncomingRequestsTab = () => {
  const dispatch = useDispatch();
  const { incoming, incomingStatus } = useSelector((state) => state.bookings);
  const [markingId, setMarkingId] = useState(null);

  useEffect(() => {
    dispatch(fetchIncomingBookings());
  }, [dispatch]);

  const handleAccept = async (id) => {
    const result = await dispatch(acceptBooking(id));
    if (acceptBooking.fulfilled.match(result)) {
      toast.success('Booking confirmed');
    } else {
      toast.error(result.payload || 'Failed to confirm booking');
    }
  };

  const handleReject = async (id) => {
    const result = await dispatch(rejectBooking({ id }));
    if (rejectBooking.fulfilled.match(result)) {
      toast.success('Booking rejected');
    } else {
      toast.error(result.payload || 'Failed to reject booking');
    }
  };

  const handleCashReceived = async (booking) => {
    const total = booking.totalPrice + booking.securityDeposit;
    if (!confirm(`Confirm you have received ₹${total} in cash for booking ${booking.bookingRef || ''}?`)) return;
    setMarkingId(booking._id);
    const result = await dispatch(markCashReceived(booking._id));
    setMarkingId(null);
    if (markCashReceived.fulfilled.match(result)) {
      toast.success('Cash marked as received');
    } else {
      toast.error(result.payload || 'Could not update payment status');
    }
  };

  if (incomingStatus === 'loading') return <p className="text-gray-500">Loading...</p>;
  if (incoming.length === 0) return <p className="text-gray-500">No booking requests yet.</p>;

  return (
    <div className="space-y-3">
      {incoming.map((booking) => (
        <div key={booking._id} className="flex flex-col sm:flex-row sm:items-center gap-4 border border-gray-200 rounded-lg p-4 bg-white">
          <div className="w-16 h-16 rounded-md bg-gray-100 overflow-hidden shrink-0 flex items-center justify-center text-2xl">
            {booking.item?.images?.[0]?.url ? (
              <img src={booking.item.images[0].url} alt="" className="w-full h-full object-cover" />
            ) : (
              <Package size={24} className="text-gray-300" aria-hidden="true" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <Link to={`/items/${booking.item?._id}`} className="font-medium text-gray-900 hover:text-brand-600">
              {booking.item?.title}
            </Link>
            {booking.bookingRef && (
              <p className="text-xs text-gray-500">
                Booking ID <span className="font-mono font-semibold text-gray-700">{booking.bookingRef}</span>
              </p>
            )}
            <p className="text-sm text-gray-500">
              {formatDate(booking.startDate)} — {formatDate(booking.endDate)} · {booking.numberOfDays} day
              {booking.numberOfDays > 1 ? 's' : ''}
            </p>
            <p className="text-sm text-gray-500">
              ₹{booking.totalPrice} rent + ₹{booking.securityDeposit} deposit · Renter: {booking.contact?.name || booking.renter?.name}
            </p>
            {booking.contact?.phone && (
              <p className="text-sm text-gray-500 flex items-center gap-1">
                <Phone size={13} /> <a href={`tel:${booking.contact.phone}`} className="hover:text-brand-600">{booking.contact.phone}</a>
              </p>
            )}
            <p className="text-sm text-gray-500 flex items-start gap-1">
              {booking.fulfillment === 'delivery' ? <Truck size={14} className="mt-0.5 shrink-0" /> : <Store size={14} className="mt-0.5 shrink-0" />}
              <span>{booking.fulfillment === 'delivery' ? `Deliver to: ${booking.deliveryAddress}` : 'Renter will pick up'}</span>
            </p>
            {booking.note && <p className="text-sm text-gray-500 italic">"{booking.note}"</p>}
          </div>

          <div className="flex flex-row sm:flex-col items-center sm:items-end gap-2 shrink-0">
            <div className="flex flex-wrap gap-1.5">
              <BookingStatusBadge status={booking.status} />
              <PaymentStatusBadge status={booking.paymentStatus} bookingStatus={booking.status} />
            </div>
            {booking.status === 'pending' && (
              <div className="flex gap-2">
                <button
                  onClick={() => handleAccept(booking._id)}
                  className="text-xs px-3 py-1 rounded-md bg-green-50 hover:bg-green-100 text-green-700"
                >
                  Accept
                </button>
                <button
                  onClick={() => handleReject(booking._id)}
                  className="text-xs px-3 py-1 rounded-md bg-red-50 hover:bg-red-100 text-red-600"
                >
                  Reject
                </button>
              </div>
            )}
            {CASH_COLLECTABLE.includes(booking.status) && booking.paymentStatus === 'unpaid' && (
              <button
                onClick={() => handleCashReceived(booking)}
                disabled={markingId === booking._id}
                className="inline-flex items-center gap-1 text-xs px-3 py-1 rounded-md bg-amber-100 hover:bg-amber-200 text-amber-900 disabled:opacity-60"
              >
                <Banknote size={13} /> {markingId === booking._id ? 'Saving...' : 'Mark cash received'}
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default IncomingRequestsTab;

import { Package, Banknote, Truck, Store } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import BookingStatusBadge from '../BookingStatusBadge';
import PaymentStatusBadge from '../PaymentStatusBadge';
import ReviewForm from '../ReviewForm';
import { fetchMyBookings, cancelBooking } from '../../features/bookings/bookingsSlice';

const formatDate = (d) => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

const MyBookingsTab = () => {
  const dispatch = useDispatch();
  const { mine, mineStatus } = useSelector((state) => state.bookings);
  const [reviewingId, setReviewingId] = useState(null);

  useEffect(() => {
    dispatch(fetchMyBookings());
  }, [dispatch]);

  const handleCancel = async (id) => {
    if (!confirm('Cancel this booking?')) return;
    const result = await dispatch(cancelBooking({ id }));
    if (cancelBooking.fulfilled.match(result)) {
      toast.success('Booking cancelled');
    } else {
      toast.error(result.payload || 'Failed to cancel booking');
    }
  };

  if (mineStatus === 'loading') return <p className="text-gray-500">Loading...</p>;
  if (mine.length === 0) return <p className="text-gray-500">You haven't booked anything yet.</p>;

  return (
    <div className="space-y-3">
      {mine.map((booking) => {
        const total = booking.totalPrice + booking.securityDeposit;
        const cashDue = booking.paymentStatus === 'unpaid' && ['pending', 'confirmed', 'ongoing'].includes(booking.status);
        return (
          <div key={booking._id} className="border border-gray-200 rounded-lg p-4 bg-white">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-md bg-gray-100 overflow-hidden shrink-0 flex items-center justify-center text-2xl">
                {booking.item?.images?.[0]?.url ? (
                  <img src={booking.item.images[0].url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <Package size={24} className="text-gray-300" aria-hidden="true" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <Link to={`/items/${booking.item?._id}`} className="font-medium text-gray-900 hover:text-brand-600">
                  {booking.item?.title || 'Item no longer available'}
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
                  ₹{booking.totalPrice} rent + ₹{booking.securityDeposit} deposit = <span className="font-semibold text-gray-700">₹{total}</span> ·
                  Owner: {booking.owner?.name}
                </p>
                <p className="text-sm text-gray-500 flex items-center gap-1">
                  {booking.fulfillment === 'delivery' ? <Truck size={14} /> : <Store size={14} />}
                  {booking.fulfillment === 'delivery' ? 'Home delivery' : 'Pick up from owner'}
                </p>
              </div>

              <div className="flex flex-col items-end gap-2 shrink-0">
                <div className="flex flex-wrap justify-end gap-1.5">
                  <BookingStatusBadge status={booking.status} />
                  <PaymentStatusBadge status={booking.paymentStatus} bookingStatus={booking.status} />
                </div>

                {['pending', 'confirmed'].includes(booking.status) && booking.paymentStatus !== 'paid' && (
                  <button
                    onClick={() => handleCancel(booking._id)}
                    className="text-xs px-3 py-1 rounded-md bg-red-50 hover:bg-red-100 text-red-600"
                  >
                    Cancel
                  </button>
                )}

                {booking.status === 'completed' && !booking.hasReview && reviewingId !== booking._id && (
                  <button
                    onClick={() => setReviewingId(booking._id)}
                    className="text-xs px-3 py-1 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-700"
                  >
                    Leave a review
                  </button>
                )}

                {booking.status === 'completed' && booking.hasReview && <span className="text-xs text-gray-400">Reviewed</span>}
              </div>
            </div>

            {cashDue && (
              <p className="mt-3 flex items-center gap-2 text-sm rounded-md bg-amber-50 text-amber-900 px-3 py-2">
                <Banknote size={16} className="shrink-0" />
                Cash on Delivery: pay ₹{total} in cash when the item is {booking.fulfillment === 'delivery' ? 'delivered' : 'collected'}.
              </p>
            )}

            {reviewingId === booking._id && (
              <ReviewForm
                bookingId={booking._id}
                onDone={() => {
                  setReviewingId(null);
                  dispatch(fetchMyBookings());
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

export default MyBookingsTab;

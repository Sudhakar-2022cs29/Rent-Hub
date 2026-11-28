import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { Banknote } from 'lucide-react';
import BookingStatusBadge from '../BookingStatusBadge';
import PaymentStatusBadge from '../PaymentStatusBadge';
import { fetchAllBookings } from '../../features/admin/adminSlice';
import { markCashReceived } from '../../features/bookings/bookingsSlice';

const formatDate = (d) => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

const CASH_COLLECTABLE = ['confirmed', 'ongoing', 'completed'];

const AllBookingsTab = () => {
  const dispatch = useDispatch();
  const { allBookings, allBookingsStatus } = useSelector((state) => state.admin);
  const [markingId, setMarkingId] = useState(null);

  useEffect(() => {
    dispatch(fetchAllBookings());
  }, [dispatch]);

  const handleCashReceived = async (b) => {
    const total = b.totalPrice + b.securityDeposit;
    if (!confirm(`Record ₹${total} cash as received for booking ${b.bookingRef || ''}?`)) return;
    setMarkingId(b._id);
    const result = await dispatch(markCashReceived(b._id));
    setMarkingId(null);
    if (markCashReceived.fulfilled.match(result)) {
      toast.success('Cash marked as received');
    } else {
      toast.error(result.payload || 'Could not update payment status');
    }
  };

  if (allBookingsStatus === 'loading') return <p className="text-gray-500">Loading...</p>;
  if (allBookings.length === 0) return <p className="text-gray-500">No bookings yet.</p>;

  return (
    <div>
      <p className="mb-3 text-sm text-gray-500">
        All payments are Cash on Delivery. "Cash received" is recorded manually by the owner or an admin — it is not verified by a payment
        gateway.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm bg-white border border-gray-200 rounded-lg overflow-hidden">
          <thead className="bg-gray-50 text-left text-gray-500">
            <tr>
              <th className="px-4 py-2">Booking ID</th>
              <th className="px-4 py-2">Item</th>
              <th className="px-4 py-2">Renter</th>
              <th className="px-4 py-2">Owner</th>
              <th className="px-4 py-2">Dates</th>
              <th className="px-4 py-2">Cash due</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Payment</th>
              <th className="px-4 py-2">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {allBookings.map((b) => (
              <tr key={b._id} className="border-t border-gray-100">
                <td className="px-4 py-2 font-mono text-xs text-gray-700 whitespace-nowrap">{b.bookingRef || '—'}</td>
                <td className="px-4 py-2">{b.item?.title || '—'}</td>
                <td className="px-4 py-2 text-gray-500">
                  {b.contact?.name || b.renter?.name}
                  {b.contact?.phone && <span className="block text-xs">{b.contact.phone}</span>}
                </td>
                <td className="px-4 py-2 text-gray-500">{b.owner?.name}</td>
                <td className="px-4 py-2 text-gray-500 whitespace-nowrap">
                  {formatDate(b.startDate)} – {formatDate(b.endDate)}
                </td>
                <td className="px-4 py-2 whitespace-nowrap">₹{b.totalPrice + b.securityDeposit}</td>
                <td className="px-4 py-2">
                  <BookingStatusBadge status={b.status} />
                </td>
                <td className="px-4 py-2">
                  <PaymentStatusBadge status={b.paymentStatus} bookingStatus={b.status} />
                </td>
                <td className="px-4 py-2">
                  {CASH_COLLECTABLE.includes(b.status) && b.paymentStatus === 'unpaid' && (
                    <button
                      onClick={() => handleCashReceived(b)}
                      disabled={markingId === b._id}
                      className="inline-flex items-center gap-1 whitespace-nowrap text-xs px-2.5 py-1 rounded-md bg-amber-100 hover:bg-amber-200 text-amber-900 disabled:opacity-60"
                    >
                      <Banknote size={13} /> {markingId === b._id ? 'Saving...' : 'Mark received'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AllBookingsTab;

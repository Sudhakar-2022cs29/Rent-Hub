import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchEarnings } from '../../features/bookings/bookingsSlice';

const EarningsSummary = () => {
  const dispatch = useDispatch();
  const { earnings, earningsStatus } = useSelector((state) => state.bookings);

  useEffect(() => {
    dispatch(fetchEarnings());
  }, [dispatch]);

  if (earningsStatus === 'loading' || !earnings) return null;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
      <div className="bg-white border border-gray-200 rounded-lg p-3">
        <p className="text-xs text-gray-500">Total earnings</p>
        <p className="text-lg font-bold text-gray-900">₹{earnings.totalEarnings}</p>
      </div>
      <div className="bg-white border border-gray-200 rounded-lg p-3">
        <p className="text-xs text-gray-500">Completed</p>
        <p className="text-lg font-bold text-gray-900">₹{earnings.completedEarnings}</p>
      </div>
      <div className="bg-white border border-gray-200 rounded-lg p-3">
        <p className="text-xs text-gray-500">Pending</p>
        <p className="text-lg font-bold text-gray-900">₹{earnings.pendingEarnings}</p>
      </div>
      <div className="bg-white border border-gray-200 rounded-lg p-3">
        <p className="text-xs text-gray-500">Confirmed bookings</p>
        <p className="text-lg font-bold text-gray-900">{earnings.bookingCounts.confirmed || 0}</p>
      </div>
    </div>
  );
};

export default EarningsSummary;

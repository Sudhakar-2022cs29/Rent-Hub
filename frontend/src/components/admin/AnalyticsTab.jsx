import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAnalytics } from '../../features/admin/adminSlice';

const StatCard = ({ label, value, sub }) => (
  <div className="bg-white border border-gray-200 rounded-lg p-4">
    <p className="text-sm text-gray-500">{label}</p>
    <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
    {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
  </div>
);

const BreakdownList = ({ title, data }) => (
  <div className="bg-white border border-gray-200 rounded-lg p-4">
    <p className="text-sm font-medium text-gray-700 mb-2">{title}</p>
    <ul className="space-y-1">
      {Object.entries(data).map(([key, value]) => (
        <li key={key} className="flex justify-between text-sm">
          <span className="capitalize text-gray-500">{key}</span>
          <span className="font-medium text-gray-900">{value}</span>
        </li>
      ))}
      {Object.keys(data).length === 0 && <li className="text-sm text-gray-400">No data yet</li>}
    </ul>
  </div>
);

const AnalyticsTab = () => {
  const dispatch = useDispatch();
  const { analytics, analyticsStatus } = useSelector((state) => state.admin);

  useEffect(() => {
    dispatch(fetchAnalytics());
  }, [dispatch]);

  if (analyticsStatus === 'loading' || !analytics) return <p className="text-gray-500">Loading...</p>;

  const totalRevenue = Object.values(analytics.revenue.byType).reduce((sum, v) => sum + v, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Users" value={analytics.users.total} sub={`+${analytics.users.newThisWeek} this week`} />
        <StatCard
          label="Total Bookings"
          value={Object.values(analytics.bookings.byStatus).reduce((a, b) => a + b, 0)}
          sub={`+${analytics.bookings.newThisWeek} this week`}
        />
        <StatCard
          label="Active Listings"
          value={analytics.items.byStatus.active || 0}
          sub={`${analytics.items.byStatus.pending || 0} pending review`}
        />
        <StatCard label="Total Revenue" value={`₹${totalRevenue}`} sub="Cash received (recorded by owners/admins)" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <BreakdownList title="Items by status" data={analytics.items.byStatus} />
        <BreakdownList title="Bookings by status" data={analytics.bookings.byStatus} />
        <BreakdownList title="Revenue by type (₹)" data={analytics.revenue.byType} />
      </div>
    </div>
  );
};

export default AnalyticsTab;

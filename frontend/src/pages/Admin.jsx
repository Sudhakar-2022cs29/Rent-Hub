import { useSearchParams } from 'react-router-dom';
import UsersTab from '../components/admin/UsersTab';
import ModerationTab from '../components/admin/ModerationTab';
import AllBookingsTab from '../components/admin/AllBookingsTab';
import AnalyticsTab from '../components/admin/AnalyticsTab';

const TABS = [
  { key: 'analytics', label: 'Analytics' },
  { key: 'listings', label: 'Listing Moderation' },
  { key: 'users', label: 'Users' },
  { key: 'bookings', label: 'All Bookings' },
];

const Admin = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = TABS.some((t) => t.key === searchParams.get('tab')) ? searchParams.get('tab') : 'analytics';

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 2xl:px-10 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Admin</h1>

      <div className="flex gap-2 border-b border-gray-200 mb-6">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setSearchParams({ tab: tab.key })}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${
              activeTab === tab.key
                ? 'border-brand-600 text-brand-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'analytics' && <AnalyticsTab />}
      {activeTab === 'listings' && <ModerationTab />}
      {activeTab === 'users' && <UsersTab />}
      {activeTab === 'bookings' && <AllBookingsTab />}
    </div>
  );
};

export default Admin;

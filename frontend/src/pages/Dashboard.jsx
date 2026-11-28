import { useSearchParams } from 'react-router-dom';
import MyListingsTab from '../components/dashboard/MyListingsTab';
import MyBookingsTab from '../components/dashboard/MyBookingsTab';
import IncomingRequestsTab from '../components/dashboard/IncomingRequestsTab';
import FavoritesTab from '../components/dashboard/FavoritesTab';

const TABS = [
  { key: 'listings', label: 'My Listings' },
  { key: 'bookings', label: 'My Bookings' },
  { key: 'requests', label: 'Booking Requests' },
  { key: 'favorites', label: 'Favorites' },
];

const Dashboard = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = TABS.some((t) => t.key === searchParams.get('tab')) ? searchParams.get('tab') : 'listings';

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 2xl:px-10 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>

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

      {activeTab === 'listings' && <MyListingsTab />}
      {activeTab === 'bookings' && <MyBookingsTab />}
      {activeTab === 'requests' && <IncomingRequestsTab />}
      {activeTab === 'favorites' && <FavoritesTab />}
    </div>
  );
};

export default Dashboard;

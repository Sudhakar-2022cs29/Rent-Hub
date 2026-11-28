import { Package } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { fetchModerationItems, approveItem, rejectItem } from '../../features/admin/adminSlice';

const STATUS_FILTERS = ['pending', 'active', 'paused', 'rejected'];

const ModerationTab = () => {
  const [statusFilter, setStatusFilter] = useState('pending');
  const dispatch = useDispatch();
  const { moderationItems, moderationStatus } = useSelector((state) => state.admin);

  useEffect(() => {
    dispatch(fetchModerationItems({ status: statusFilter }));
  }, [statusFilter, dispatch]);

  const handleApprove = async (id) => {
    const result = await dispatch(approveItem(id));
    if (approveItem.fulfilled.match(result)) {
      toast.success('Item approved');
    } else {
      toast.error(result.payload || 'Failed to approve item');
    }
  };

  const handleReject = async (id) => {
    const result = await dispatch(rejectItem(id));
    if (rejectItem.fulfilled.match(result)) {
      toast.success('Item rejected');
    } else {
      toast.error(result.payload || 'Failed to reject item');
    }
  };

  return (
    <div>
      <div className="flex gap-2 mb-4">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`text-sm px-3 py-1.5 rounded-md capitalize ${
              statusFilter === s ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {moderationStatus === 'loading' && <p className="text-gray-500">Loading...</p>}
      {moderationStatus === 'succeeded' && moderationItems.length === 0 && (
        <p className="text-gray-500">No {statusFilter} items.</p>
      )}

      <div className="space-y-3">
        {moderationItems.map((item) => (
          <div key={item._id} className="flex items-center gap-4 border border-gray-200 rounded-lg p-4 bg-white">
            <div className="w-16 h-16 rounded-md bg-gray-100 overflow-hidden shrink-0 flex items-center justify-center text-2xl">
              {item.images?.[0]?.url ? (
                <img src={item.images[0].url} alt="" className="w-full h-full object-cover" />
              ) : (
                <Package size={24} className="text-gray-300" aria-hidden="true" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <Link to={`/items/${item._id}`} className="font-medium text-gray-900 hover:text-brand-600">
                {item.title}
              </Link>
              <p className="text-sm text-gray-500">
                {item.category?.name} · {item.location} · ₹{item.pricePerDay}/day
              </p>
              <p className="text-sm text-gray-500">Owner: {item.owner?.name} ({item.owner?.email})</p>
            </div>
            {statusFilter === 'pending' && (
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => handleApprove(item._id)}
                  className="text-xs px-3 py-1 rounded-md bg-green-50 hover:bg-green-100 text-green-700"
                >
                  Approve
                </button>
                <button
                  onClick={() => handleReject(item._id)}
                  className="text-xs px-3 py-1 rounded-md bg-red-50 hover:bg-red-100 text-red-600"
                >
                  Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default ModerationTab;

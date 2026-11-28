import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import ItemCard from '../ItemCard';
import EarningsSummary from './EarningsSummary';
import { fetchMyItems, deleteItem } from '../../features/items/itemsSlice';

const MyListingsTab = () => {
  const dispatch = useDispatch();
  const { mine, mineStatus } = useSelector((state) => state.items);

  useEffect(() => {
    dispatch(fetchMyItems());
  }, [dispatch]);

  const handleDelete = async (id) => {
    if (!confirm('Delete this listing? This cannot be undone.')) return;
    const result = await dispatch(deleteItem(id));
    if (deleteItem.fulfilled.match(result)) {
      toast.success('Listing deleted');
    } else {
      toast.error(result.payload || 'Failed to delete listing');
    }
  };

  return (
    <div>
      <EarningsSummary />

      <div className="flex items-center justify-end mb-4">
        <Link
          to="/items/new"
          className="text-sm px-4 py-2 rounded-md bg-brand-600 hover:bg-brand-700 text-white font-medium"
        >
          + List an item
        </Link>
      </div>

      {mineStatus === 'loading' && <p className="text-gray-500">Loading...</p>}
      {mineStatus === 'succeeded' && mine.length === 0 && (
        <p className="text-gray-500">You haven't listed anything yet.</p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {mine.map((item) => (
          <div key={item._id}>
            <ItemCard item={item} showStatus showFavorite={false} />
            <div className="flex gap-2 mt-2">
              <Link
                to={`/items/${item._id}/edit`}
                className="flex-1 text-center text-sm px-3 py-1.5 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-700"
              >
                Edit
              </Link>
              <button
                onClick={() => handleDelete(item._id)}
                className="flex-1 text-sm px-3 py-1.5 rounded-md bg-red-50 hover:bg-red-100 text-red-600"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MyListingsTab;

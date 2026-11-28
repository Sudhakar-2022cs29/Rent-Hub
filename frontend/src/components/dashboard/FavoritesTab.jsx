import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import ItemCard from '../ItemCard';
import { fetchFavoriteItems, fetchFavoriteIds } from '../../features/favorites/favoritesSlice';

const FavoritesTab = () => {
  const dispatch = useDispatch();
  const { items, itemsStatus } = useSelector((state) => state.favorites);

  useEffect(() => {
    dispatch(fetchFavoriteItems());
    dispatch(fetchFavoriteIds());
  }, [dispatch]);

  if (itemsStatus === 'loading') return <p className="text-gray-500">Loading...</p>;
  if (items.length === 0) return <p className="text-gray-500">You haven't favorited anything yet.</p>;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {items.map((item) => (
        <ItemCard key={item._id} item={item} />
      ))}
    </div>
  );
};

export default FavoritesTab;

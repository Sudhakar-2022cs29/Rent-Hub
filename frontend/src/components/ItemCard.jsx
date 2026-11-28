import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Heart, MapPin, Star } from 'lucide-react';
import { toggleFavorite } from '../features/favorites/favoritesSlice';
import { getCategoryIcon } from '../utils/categoryIcons';

const STATUS_STYLES = {
  active: 'bg-green-100 text-green-700',
  paused: 'bg-gray-100 text-gray-600',
  pending: 'bg-yellow-100 text-yellow-800',
  rejected: 'bg-red-100 text-red-700',
};

export const CONDITION_LABELS = {
  new: 'Brand new',
  'like-new': 'Like new',
  good: 'Good',
  fair: 'Fair',
};

const ItemCard = ({ item, showStatus = false, showFavorite = true }) => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { ids: favoriteIds } = useSelector((state) => state.favorites);
  const [imageFailed, setImageFailed] = useState(false);
  const isFavorited = favoriteIds.includes(item._id);
  const FallbackIcon = getCategoryIcon(item.category?.slug);
  const imageUrl = item.images?.[0]?.url;

  const handleToggleFavorite = (e) => {
    e.preventDefault();
    dispatch(toggleFavorite(item._id));
  };

  return (
    <Link
      to={`/items/${item._id}`}
      className="group relative flex flex-col bg-white rounded-2xl border border-gray-200 overflow-hidden transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-brand-600"
    >
      {showFavorite && user && (
        <button
          onClick={handleToggleFavorite}
          aria-label={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
          aria-pressed={isFavorited}
          className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-white shadow-sm border border-gray-100 flex items-center justify-center cursor-pointer transition-transform hover:scale-110"
        >
          <Heart size={16} className={isFavorited ? 'fill-red-500 text-red-500' : 'text-gray-500'} />
        </button>
      )}

      {showStatus && (
        <span
          className={`absolute top-2.5 left-2.5 z-10 text-xs px-2 py-0.5 rounded-full capitalize font-medium ${STATUS_STYLES[item.status]}`}
        >
          {item.status}
        </span>
      )}

      <div className="aspect-[4/3] bg-gray-50 flex items-center justify-center p-4 overflow-hidden">
        {imageUrl && !imageFailed ? (
          <img
            src={imageUrl}
            alt={item.title}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="max-w-full max-h-full object-contain transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <FallbackIcon size={52} strokeWidth={1.25} className="text-gray-300" aria-hidden="true" />
        )}
      </div>

      <div className="p-3.5 flex flex-col flex-1">
        <h3 className="font-sans text-sm font-semibold text-gray-900 leading-snug line-clamp-1 group-hover:text-brand-600 transition-colors">
          {item.title}
        </h3>

        <p className="mt-1 text-brand-600">
          <span className="font-semibold tabular-nums">₹{item.pricePerDay}</span>
          <span className="text-xs text-gray-500">/day</span>
        </p>

        <div className="mt-auto pt-2 flex items-center justify-between gap-2 text-xs text-gray-500">
          {item.numReviews > 0 ? (
            <span className="inline-flex items-center gap-1">
              <Star size={13} className="fill-amber-400 text-amber-400" />
              <span className="font-medium text-gray-800">{item.averageRating.toFixed(1)}</span>
              <span>({item.numReviews})</span>
            </span>
          ) : (
            <span className="font-medium text-brand-600">New</span>
          )}
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin size={12} className="shrink-0" /> {item.location}
          </span>
        </div>
      </div>
    </Link>
  );
};

export default ItemCard;

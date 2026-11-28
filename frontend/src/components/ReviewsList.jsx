import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import StarRating from './StarRating';
import { fetchItemReviews, clearItemReviews } from '../features/reviews/reviewsSlice';

const formatDate = (d) => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

const ReviewsList = ({ itemId }) => {
  const dispatch = useDispatch();
  const { byItem: reviews, byItemStatus } = useSelector((state) => state.reviews);

  useEffect(() => {
    dispatch(fetchItemReviews(itemId));
    return () => dispatch(clearItemReviews());
  }, [itemId, dispatch]);

  if (byItemStatus === 'loading') return <p className="text-sm text-gray-500">Loading reviews...</p>;
  if (reviews.length === 0) return <p className="text-sm text-gray-500">No reviews yet.</p>;

  return (
    <div className="space-y-4">
      {reviews.map((review) => (
        <div key={review._id} className="border-b border-gray-100 pb-4 last:border-0">
          <div className="flex items-center justify-between">
            <span className="font-medium text-gray-900 text-sm">{review.reviewer?.name || 'Anonymous'}</span>
            <span className="text-xs text-gray-400">{formatDate(review.createdAt)}</span>
          </div>
          <StarRating value={review.rating} size="text-sm" />
          {review.comment && <p className="text-sm text-gray-600 mt-1">{review.comment}</p>}
        </div>
      ))}
    </div>
  );
};

export default ReviewsList;

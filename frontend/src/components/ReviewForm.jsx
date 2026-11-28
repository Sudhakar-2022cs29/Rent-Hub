import { useState } from 'react';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import StarRating from './StarRating';
import { createReview } from '../features/reviews/reviewsSlice';

const ReviewForm = ({ bookingId, onDone }) => {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const dispatch = useDispatch();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating === 0) {
      toast.error('Please select a star rating');
      return;
    }

    setSubmitting(true);
    const result = await dispatch(createReview({ bookingId, rating, comment }));
    setSubmitting(false);

    if (createReview.fulfilled.match(result)) {
      toast.success('Review submitted');
      onDone();
    } else {
      toast.error(result.payload || 'Failed to submit review');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-3 p-3 border border-gray-200 rounded-md bg-gray-50 space-y-2">
      <StarRating value={rating} onChange={setRating} size="text-2xl" />
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="How was your experience? (optional)"
        rows={2}
        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
      />
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="text-xs px-3 py-1.5 rounded-md bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white"
        >
          {submitting ? 'Submitting...' : 'Submit review'}
        </button>
        <button type="button" onClick={onDone} className="text-xs px-3 py-1.5 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-700">
          Cancel
        </button>
      </div>
    </form>
  );
};

export default ReviewForm;

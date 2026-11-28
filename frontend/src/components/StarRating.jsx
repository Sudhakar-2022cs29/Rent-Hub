// Read-only by default; pass `onChange` to make it an interactive picker
// (used by the review form).
const StarRating = ({ value, onChange, size = 'text-base' }) => {
  const stars = [1, 2, 3, 4, 5];
  const interactive = Boolean(onChange);

  return (
    <div className={`inline-flex gap-0.5 ${size}`}>
      {stars.map((star) => (
        <span
          key={star}
          onClick={interactive ? () => onChange(star) : undefined}
          className={`${interactive ? 'cursor-pointer' : ''} ${star <= value ? 'text-yellow-400' : 'text-gray-300'}`}
        >
          ★
        </span>
      ))}
    </div>
  );
};

export default StarRating;

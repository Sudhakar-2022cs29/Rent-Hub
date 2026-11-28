const STYLES = {
  pending: 'bg-yellow-100 text-yellow-700',
  confirmed: 'bg-blue-100 text-blue-700',
  ongoing: 'bg-brand-100 text-brand-700',
  completed: 'bg-green-100 text-green-700',
  cancelled: 'bg-gray-100 text-gray-600',
  rejected: 'bg-red-100 text-red-700',
};

const BookingStatusBadge = ({ status }) => (
  <span className={`text-xs px-2 py-0.5 rounded-full whitespace-nowrap capitalize ${STYLES[status]}`}>{status}</span>
);

export default BookingStatusBadge;

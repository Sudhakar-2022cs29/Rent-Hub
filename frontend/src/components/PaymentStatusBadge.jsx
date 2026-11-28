import { Banknote } from 'lucide-react';

// Cash on Delivery: "unpaid" means the cash hasn't been collected yet — unless
// the booking was cancelled/rejected, in which case nothing is owed.
const LABELS = {
  unpaid: { text: 'Cash pending', style: 'bg-amber-50 text-amber-800 border-amber-200' },
  paid: { text: 'Cash received', style: 'bg-green-50 text-green-700 border-green-200' },
  refunded: { text: 'Refunded', style: 'bg-blue-50 text-blue-700 border-blue-200' },
  none: { text: 'No payment due', style: 'bg-gray-50 text-gray-500 border-gray-200' },
};

const PaymentStatusBadge = ({ status, bookingStatus }) => {
  const key = status === 'unpaid' && ['cancelled', 'rejected'].includes(bookingStatus) ? 'none' : status;
  const { text, style } = LABELS[key] || LABELS.unpaid;
  return (
    <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border whitespace-nowrap ${style}`}>
      <Banknote size={12} aria-hidden="true" /> {text}
    </span>
  );
};

export default PaymentStatusBadge;

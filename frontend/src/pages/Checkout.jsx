import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { ArrowLeft, Banknote, CalendarDays, MapPin, PackageSearch, Truck, Store } from 'lucide-react';
import { fetchItemById, fetchItemAvailability, clearCurrentItem } from '../features/items/itemsSlice';
import { createBooking } from '../features/bookings/bookingsSlice';
import { getCategoryIcon } from '../utils/categoryIcons';

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const PHONE_RE = /^[6-9]\d{9}$/;
const toInputDate = (date) => date.toISOString().slice(0, 10);
const rangesOverlap = (startA, endA, startB, endB) => startA < endB && endA > startB;
const formatDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

const inputClass =
  'w-full h-11 px-3 border border-gray-300 rounded-lg text-base bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500';
const labelClass = 'block text-sm font-semibold text-gray-700 mb-1';

const FieldError = ({ message }) =>
  message ? (
    <p className="mt-1 text-sm text-red-600" role="alert">
      {message}
    </p>
  ) : null;

const Checkout = () => {
  const { itemId } = useParams();
  const [searchParams] = useSearchParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { current: item, currentStatus, availability } = useSelector((state) => state.items);
  const { user } = useSelector((state) => state.auth);
  const today = useMemo(() => toInputDate(new Date()), []);

  const [form, setForm] = useState({
    startDate: searchParams.get('start') || '',
    endDate: searchParams.get('end') || '',
    name: user?.name || '',
    phone: user?.phone || '',
    fulfillment: 'pickup',
    deliveryAddress: '',
    note: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  // A ref (not state) so a fast double-click can't slip a second request through
  // before React re-renders the disabled button.
  const submittedRef = useRef(false);

  useEffect(() => {
    dispatch(fetchItemById(itemId));
    dispatch(fetchItemAvailability(itemId));
    return () => dispatch(clearCurrentItem());
  }, [itemId, dispatch]);

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((errs) => ({ ...errs, [field]: undefined }));
  };

  const blocked = useMemo(
    () => availability.map((r) => ({ from: new Date(r.from), to: new Date(r.to) })),
    [availability]
  );

  const dateError = useMemo(() => {
    if (!form.startDate || !form.endDate) return null;
    const start = new Date(form.startDate);
    const end = new Date(form.endDate);
    if (form.startDate < today) return 'Start date cannot be in the past';
    if (end <= start) return 'End date must be after the start date';
    if (blocked.some((r) => rangesOverlap(start, end, r.from, r.to))) return 'The item is already booked for part of these dates';
    return null;
  }, [form.startDate, form.endDate, blocked, today]);

  const days =
    form.startDate && form.endDate && !dateError
      ? Math.round((new Date(form.endDate) - new Date(form.startDate)) / MS_PER_DAY)
      : 0;

  if (currentStatus === 'failed') {
    return (
      <div className="max-w-md mx-auto text-center py-20 px-4">
        <PackageSearch size={56} strokeWidth={1.5} className="mx-auto text-gray-300" />
        <h1 className="mt-4 text-2xl font-bold text-gray-900">This item isn't available</h1>
        <p className="mt-2 text-gray-500">It may have been removed or paused by the owner.</p>
        <Link to="/browse" className="mt-6 inline-flex h-11 items-center px-6 rounded-lg bg-brand-600 text-white font-semibold hover:bg-brand-700">
          Browse rentals
        </Link>
      </div>
    );
  }

  if (currentStatus !== 'succeeded' || !item) {
    return <p className="text-center py-20 text-gray-500">Loading checkout...</p>;
  }

  const isOwner = user && item.owner._id === user.id;
  const rent = days * item.pricePerDay;
  const deposit = item.securityDeposit || 0;
  const total = rent + deposit;
  const FallbackIcon = getCategoryIcon(item.category?.slug);

  const validate = () => {
    const next = {};
    if (!form.startDate) next.startDate = 'Choose a start date';
    if (!form.endDate) next.endDate = 'Choose an end date';
    if (dateError) next.endDate = dateError;
    if (!form.name.trim()) next.name = 'Enter your full name';
    if (!PHONE_RE.test(form.phone.trim())) next.phone = 'Enter a valid 10-digit mobile number';
    if (form.fulfillment === 'delivery' && !form.deliveryAddress.trim()) next.deliveryAddress = 'Enter the delivery address';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (submittedRef.current) return;
    if (!validate()) {
      toast.error('Please fix the highlighted fields');
      return;
    }

    submittedRef.current = true;
    setSubmitting(true);
    const result = await dispatch(
      createBooking({
        itemId: item._id,
        startDate: form.startDate,
        endDate: form.endDate,
        contact: { name: form.name.trim(), phone: form.phone.trim() },
        fulfillment: form.fulfillment,
        deliveryAddress: form.fulfillment === 'delivery' ? form.deliveryAddress.trim() : '',
        note: form.note.trim(),
      })
    );

    if (createBooking.fulfilled.match(result)) {
      navigate(`/bookings/${result.payload._id}/confirmation`, { replace: true });
      return;
    }

    // Only re-enable after a failure — the booking was not saved.
    submittedRef.current = false;
    setSubmitting(false);
    toast.error(result.payload || 'Could not place the booking. Please try again.');
    dispatch(fetchItemAvailability(itemId));
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 2xl:px-10 py-6">
      <Link to={`/items/${item._id}`} className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-brand-600">
        <ArrowLeft size={16} /> Back to item
      </Link>
      <h1 className="mt-3 text-2xl md:text-3xl font-bold text-gray-900">Checkout</h1>

      {isOwner ? (
        <p className="mt-6 bg-white border border-gray-200 rounded-2xl p-6 text-gray-600">You can't book your own listing.</p>
      ) : (
        <form onSubmit={handleConfirm} noValidate className="mt-6 grid lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2 space-y-6">
            {/* Rental dates */}
            <section className="bg-white border border-gray-200 rounded-2xl p-5 md:p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                <CalendarDays size={20} className="text-brand-600" /> Rental dates
              </h2>
              <div className="mt-4 grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="startDate" className={labelClass}>
                    Start date
                  </label>
                  <input id="startDate" type="date" min={today} value={form.startDate} onChange={set('startDate')} className={inputClass} />
                  <FieldError message={errors.startDate} />
                </div>
                <div>
                  <label htmlFor="endDate" className={labelClass}>
                    End date
                  </label>
                  <input
                    id="endDate"
                    type="date"
                    min={form.startDate || today}
                    value={form.endDate}
                    onChange={set('endDate')}
                    className={inputClass}
                  />
                  <FieldError message={errors.endDate || dateError} />
                </div>
              </div>
              {days > 0 && (
                <p className="mt-3 text-sm text-gray-600">
                  {formatDate(form.startDate)} → {formatDate(form.endDate)} ·{' '}
                  <span className="font-semibold text-gray-900">
                    {days} day{days > 1 ? 's' : ''}
                  </span>
                </p>
              )}
            </section>

            {/* Contact + delivery */}
            <section className="bg-white border border-gray-200 rounded-2xl p-5 md:p-6">
              <h2 className="text-lg font-bold text-gray-900">Your details</h2>
              <div className="mt-4 grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="name" className={labelClass}>
                    Full name
                  </label>
                  <input id="name" type="text" autoComplete="name" value={form.name} onChange={set('name')} className={inputClass} />
                  <FieldError message={errors.name} />
                </div>
                <div>
                  <label htmlFor="phone" className={labelClass}>
                    Mobile number
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    maxLength={10}
                    placeholder="10-digit mobile"
                    value={form.phone}
                    onChange={set('phone')}
                    className={inputClass}
                  />
                  <FieldError message={errors.phone} />
                </div>
              </div>

              <fieldset className="mt-5">
                <legend className={labelClass}>How will you get the item?</legend>
                <div className="grid sm:grid-cols-2 gap-3">
                  {[
                    { value: 'pickup', icon: Store, title: 'Pick up from owner', text: `Collect it in ${item.location}` },
                    { value: 'delivery', icon: Truck, title: 'Home delivery', text: 'Owner delivers to your address' },
                  ].map(({ value, icon: Icon, title, text }) => (
                    <label
                      key={value}
                      className={`flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-colors ${
                        form.fulfillment === value ? 'border-brand-600 bg-brand-50' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="fulfillment"
                        value={value}
                        checked={form.fulfillment === value}
                        onChange={set('fulfillment')}
                        className="mt-1 accent-brand-600"
                      />
                      <span>
                        <span className="flex items-center gap-1.5 font-semibold text-gray-900">
                          <Icon size={16} /> {title}
                        </span>
                        <span className="text-sm text-gray-500">{text}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {form.fulfillment === 'delivery' && (
                <div className="mt-4">
                  <label htmlFor="deliveryAddress" className={labelClass}>
                    Delivery address
                  </label>
                  <textarea
                    id="deliveryAddress"
                    rows={3}
                    autoComplete="street-address"
                    value={form.deliveryAddress}
                    onChange={set('deliveryAddress')}
                    className={`${inputClass} h-auto py-2`}
                  />
                  <FieldError message={errors.deliveryAddress} />
                </div>
              )}

              <div className="mt-4">
                <label htmlFor="note" className={labelClass}>
                  Note for the owner <span className="font-normal text-gray-400">(optional)</span>
                </label>
                <input
                  id="note"
                  type="text"
                  maxLength={500}
                  placeholder="e.g. best time to call"
                  value={form.note}
                  onChange={set('note')}
                  className={inputClass}
                />
              </div>
            </section>

            {/* Payment */}
            <section className="bg-white border border-gray-200 rounded-2xl p-5 md:p-6">
              <h2 className="text-lg font-bold text-gray-900">Payment method</h2>
              <label className="mt-4 flex items-start gap-3 p-4 rounded-xl border-2 border-brand-600 bg-brand-50">
                <input type="radio" name="paymentMethod" value="cod" checked readOnly className="mt-1 accent-brand-600" />
                <span>
                  <span className="flex items-center gap-1.5 font-semibold text-gray-900">
                    <Banknote size={18} /> Cash on Delivery (COD)
                  </span>
                  <span className="text-sm text-gray-600">
                    Pay by cash when your rental item is delivered or collected.
                  </span>
                </span>
              </label>
              <p className="mt-2 text-xs text-gray-500">Cash on Delivery is the only payment option. Nothing is charged online.</p>
            </section>
          </div>

          {/* Summary */}
          <aside className="lg:sticky lg:top-36 bg-white border border-gray-200 rounded-2xl p-5 md:p-6 shadow-sm">
            <h2 className="text-lg font-bold text-gray-900">Order summary</h2>
            <div className="mt-4 flex gap-3">
              <div className="w-20 h-20 shrink-0 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center overflow-hidden">
                {item.images?.[0]?.url ? (
                  <img src={item.images[0].url} alt="" className="max-w-full max-h-full object-contain" />
                ) : (
                  <FallbackIcon size={32} className="text-gray-300" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-gray-900 line-clamp-2">{item.title}</p>
                <p className="text-sm text-gray-500 flex items-center gap-1">
                  <MapPin size={13} /> {item.location}
                </p>
                <p className="text-sm text-gray-500">Owner: {item.owner.name}</p>
              </div>
            </div>

            <dl className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-gray-600">
                  Rent (₹{item.pricePerDay} × {days || 0} day{days === 1 ? '' : 's'})
                </dt>
                <dd className="font-medium tabular-nums">₹{rent}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-600">Refundable deposit</dt>
                <dd className="font-medium tabular-nums">₹{deposit}</dd>
              </div>
              <div className="flex justify-between pt-3 border-t border-gray-100 text-base">
                <dt className="font-bold text-gray-900">Total payable in cash</dt>
                <dd className="font-bold text-gray-900 tabular-nums">₹{days ? total : 0}</dd>
              </div>
            </dl>

            <button
              type="submit"
              disabled={submitting || !days}
              className="mt-5 w-full h-12 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-bold cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Placing booking...' : 'Confirm Booking'}
            </button>
            <p className="mt-3 text-xs text-gray-500 text-center">
              The owner will confirm your request. You pay in cash on delivery or pickup.
            </p>
          </aside>
        </form>
      )}
    </div>
  );
};

export default Checkout;

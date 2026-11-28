import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  ChevronRight,
  Heart,
  MapPin,
  Star,
  ShieldCheck,
  Wallet,
  CalendarCheck,
  MessageCircle,
  Bot,
  Pencil,
  PackageSearch,
  BadgeCheck,
} from 'lucide-react';
import { fetchItemById, fetchItemAvailability, clearCurrentItem } from '../features/items/itemsSlice';
import { startConversation } from '../features/chat/chatSlice';
import { toggleFavorite, fetchFavoriteIds } from '../features/favorites/favoritesSlice';
import { setAssistantPrefill } from '../features/ai/aiSlice';
import BookingCalendar from '../components/BookingCalendar';
import ReviewsList from '../components/ReviewsList';
import { CONDITION_LABELS } from '../components/ItemCard';
import { getCategoryIcon } from '../utils/categoryIcons';

const DetailSkeleton = () => (
  <div className="w-full px-4 sm:px-6 lg:px-8 2xl:px-10 py-8 grid lg:grid-cols-12 gap-6 animate-pulse" aria-hidden="true">
    <div className="lg:col-span-5 aspect-square bg-white rounded-2xl border border-gray-200" />
    <div className="lg:col-span-4 space-y-4">
      <div className="h-4 w-1/4 bg-gray-200 rounded" />
      <div className="h-8 w-4/5 bg-gray-200 rounded" />
      <div className="h-10 w-1/3 bg-gray-200 rounded" />
      <div className="h-24 bg-gray-200 rounded" />
    </div>
    <div className="lg:col-span-3 h-72 bg-white rounded-2xl border border-gray-200" />
  </div>
);

const ItemDetail = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { current: item, currentStatus, availability } = useSelector((state) => state.items);
  const { user, bootstrapped } = useSelector((state) => state.auth);
  const { ids: favoriteIds } = useSelector((state) => state.favorites);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    setActiveImage(0);
    dispatch(fetchItemById(id));
    dispatch(fetchItemAvailability(id));
    return () => dispatch(clearCurrentItem());
  }, [id, dispatch]);

  useEffect(() => {
    if (user) dispatch(fetchFavoriteIds());
  }, [dispatch, user]);

  if (currentStatus === 'failed') {
    return (
      <div className="max-w-md mx-auto text-center py-20 px-4">
        <PackageSearch size={56} strokeWidth={1.5} className="mx-auto text-gray-300" />
        <h1 className="mt-4 text-2xl font-bold text-gray-900">This rental isn't available</h1>
        <p className="mt-2 text-gray-500">It may have been removed or paused by the owner.</p>
        <Link to="/browse" className="mt-6 inline-flex h-11 items-center px-6 rounded-lg bg-brand-600 text-white font-semibold hover:bg-brand-700">
          Browse other rentals
        </Link>
      </div>
    );
  }

  if (currentStatus === 'loading' || !item) return <DetailSkeleton />;

  const isOwner = user && item.owner._id === user.id;
  const isFavorited = favoriteIds.includes(item._id);
  const FallbackIcon = getCategoryIcon(item.category?.slug);

  const handleMessageOwner = async () => {
    const result = await dispatch(startConversation({ recipientId: item.owner._id, itemId: item._id }));
    if (startConversation.fulfilled.match(result)) {
      navigate(`/messages?c=${result.payload._id}`);
    } else {
      toast.error(result.payload || 'Failed to start conversation');
    }
  };

  const handleAskAssistant = () => {
    dispatch(setAssistantPrefill(`Tell me about "${item.title}" in ${item.location}. Is it a good rental choice?`));
  };

  // Dates picked here are carried over; the booking itself is placed on the checkout page.
  const handleRentNow = ({ startDate, endDate }) => {
    navigate('/checkout/' + item._id + '?start=' + startDate + '&end=' + endDate);
  };

  const highlights = [
    { icon: Wallet, text: `₹${item.securityDeposit} refundable security deposit` },
    { icon: ShieldCheck, text: 'Secure online payment after the owner confirms' },
    { icon: CalendarCheck, text: 'Choose your own start and end dates' },
    { icon: MessageCircle, text: 'Chat with the owner before booking' },
  ];

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 2xl:px-10 py-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-gray-500 mb-4 overflow-hidden">
        <Link to="/" className="hover:text-brand-600 shrink-0">Home</Link>
        <ChevronRight size={14} className="shrink-0" />
        <Link to={`/browse?category=${item.category?._id}`} className="hover:text-brand-600 shrink-0">
          {item.category?.name}
        </Link>
        <ChevronRight size={14} className="shrink-0" />
        <span className="text-gray-900 truncate">{item.title}</span>
      </nav>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Gallery */}
        <div className="lg:col-span-5 lg:sticky lg:top-32">
          <div className="flex gap-3">
            {item.images?.length > 1 && (
              <div className="hidden sm:flex flex-col gap-2 w-16 shrink-0">
                {item.images.map((img, i) => (
                  <button
                    key={img.publicId}
                    onClick={() => setActiveImage(i)}
                    onMouseEnter={() => setActiveImage(i)}
                    aria-label={`Show photo ${i + 1}`}
                    aria-current={i === activeImage}
                    className={`w-16 h-16 bg-white rounded-lg overflow-hidden border-2 p-1 cursor-pointer transition-colors ${
                      i === activeImage ? 'border-brand-600' : 'border-gray-200 hover:border-gray-400'
                    }`}
                  >
                    <img src={img.url} alt="" className="w-full h-full object-contain" />
                  </button>
                ))}
              </div>
            )}

            <div className="relative flex-1 aspect-square bg-white rounded-2xl border border-gray-200 flex items-center justify-center p-6 overflow-hidden">
              {item.images?.length ? (
                <img src={item.images[activeImage].url} alt={item.title} className="max-w-full max-h-full object-contain" />
              ) : (
                <FallbackIcon size={96} strokeWidth={1} className="text-gray-300" aria-hidden="true" />
              )}
              {user && !isOwner && (
                <button
                  onClick={() => dispatch(toggleFavorite(item._id))}
                  aria-label={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
                  aria-pressed={isFavorited}
                  className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white shadow-md border border-gray-100 flex items-center justify-center cursor-pointer hover:scale-105 transition-transform"
                >
                  <Heart size={20} className={isFavorited ? 'fill-brand-600 text-brand-600' : 'text-gray-500'} />
                </button>
              )}
            </div>
          </div>

          {item.images?.length > 1 && (
            <div className="sm:hidden flex gap-2 mt-3 overflow-x-auto">
              {item.images.map((img, i) => (
                <button
                  key={img.publicId}
                  onClick={() => setActiveImage(i)}
                  aria-label={`Show photo ${i + 1}`}
                  className={`w-14 h-14 shrink-0 bg-white rounded-lg border-2 p-1 ${
                    i === activeImage ? 'border-brand-600' : 'border-gray-200'
                  }`}
                >
                  <img src={img.url} alt="" className="w-full h-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-200 p-6">
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
              {item.category?.name}
              {item.subCategory && item.subCategory.toLowerCase() !== item.category?.name?.toLowerCase() ? ` · ${item.subCategory}` : ''}
            </p>
            {isOwner && (
              <Link
                to={`/items/${item._id}/edit`}
                className="inline-flex items-center gap-1.5 text-sm px-3 h-9 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold"
              >
                <Pencil size={14} /> Edit
              </Link>
            )}
          </div>

          <h1 className="mt-2 text-2xl md:text-3xl font-bold text-gray-900 leading-tight">{item.title}</h1>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            {item.numReviews > 0 ? (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-green-600 text-white font-bold">
                  {item.averageRating.toFixed(1)} <Star size={12} className="fill-white" />
                </span>
                <a href="#reviews" className="text-gray-500 hover:text-brand-600">
                  {item.numReviews} review{item.numReviews > 1 ? 's' : ''}
                </a>
              </span>
            ) : (
              <span className="text-xs font-semibold text-brand-600 bg-brand-50 px-2 py-0.5 rounded">New listing</span>
            )}
            <span className="inline-flex items-center gap-1 text-gray-500">
              <MapPin size={15} /> {item.location}
            </span>
          </div>

          <div className="mt-5 pb-5 border-b border-gray-100">
            <p className="text-gray-900">
              <span className="font-display text-4xl font-bold tabular-nums">₹{item.pricePerDay}</span>
              <span className="text-lg text-gray-500"> / day</span>
            </p>
            <p className="text-sm text-gray-500 mt-1">+ ₹{item.securityDeposit} refundable deposit</p>
          </div>

          <div className="py-5 border-b border-gray-100">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-3 font-sans">Rental highlights</h2>
            <ul className="space-y-2.5">
              {highlights.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-3 text-sm text-gray-700">
                  <Icon size={18} className="text-brand-600 shrink-0 mt-0.5" /> {text}
                </li>
              ))}
            </ul>
          </div>

          <dl className="py-5 border-b border-gray-100 grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-gray-500">Condition</dt>
              <dd className="font-semibold text-gray-900 mt-0.5">{CONDITION_LABELS[item.condition] || item.condition}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Category</dt>
              <dd className="font-semibold text-gray-900 mt-0.5">{item.category?.name}</dd>
            </div>
          </dl>

          <div className="pt-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-2 font-sans">About this item</h2>
            <p className="text-gray-700 leading-relaxed whitespace-pre-line">{item.description}</p>
          </div>
        </div>

        {/* Booking box */}
        <div className="lg:col-span-3 lg:sticky lg:top-32 space-y-4">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-lg p-5">
            <p className="text-gray-900 mb-4">
              <span className="font-display text-2xl font-bold tabular-nums">₹{item.pricePerDay}</span>
              <span className="text-gray-500"> / day</span>
            </p>

            {isOwner ? (
              <p className="text-sm text-gray-500 text-center bg-gray-50 rounded-lg p-4">This is your own listing.</p>
            ) : !bootstrapped ? null : !user ? (
              <Link
                to="/login"
                state={{ from: { pathname: `/items/${item._id}` } }}
                className="flex items-center justify-center w-full h-12 bg-brand-600 hover:bg-brand-700 text-white rounded-lg font-bold transition-colors"
              >
                Log in to book
              </Link>
            ) : (
              <BookingCalendar pricePerDay={item.pricePerDay} blockedRanges={availability} onSubmit={handleRentNow} submitting={false} />
            )}

            <p className="mt-3 text-xs text-gray-500 text-center">Pay in cash on delivery or pickup. Nothing is charged online.</p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Listed by</p>
            <div className="mt-3 flex items-center gap-3">
              <span className="w-12 h-12 rounded-full bg-ink-900 text-amber-400 font-display text-lg font-bold flex items-center justify-center">
                {item.owner.name.charAt(0).toUpperCase()}
              </span>
              <div>
                <p className="font-bold text-gray-900 flex items-center gap-1">
                  {item.owner.name} <BadgeCheck size={16} className="text-sky-500" aria-label="RentIt member" />
                </p>
                <p className="text-xs text-gray-500">RentIt owner</p>
              </div>
            </div>
            {user && !isOwner && (
              <>
                <button
                  onClick={handleMessageOwner}
                  className="mt-4 w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg border-2 border-ink-900 text-ink-900 font-bold hover:bg-ink-900 hover:text-white cursor-pointer transition-colors"
                >
                  <MessageCircle size={18} /> Message owner
                </button>
                <button
                  onClick={handleAskAssistant}
                  className="mt-2 w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg border-2 border-brand-600 text-brand-600 font-bold hover:bg-brand-600 hover:text-white cursor-pointer transition-colors"
                >
                  <Bot size={18} /> Ask AI about this item
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <section id="reviews" className="mt-8 bg-white rounded-2xl border border-gray-200 p-6 scroll-mt-32">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Ratings & reviews</h2>
        <ReviewsList itemId={item._id} />
      </section>
    </div>
  );
};

export default ItemDetail;

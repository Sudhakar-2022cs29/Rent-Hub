import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { SlidersHorizontal, SearchX } from 'lucide-react';
import FilterSidebar from '../components/FilterSidebar';
import ItemCard from '../components/ItemCard';
import ItemCardSkeleton from '../components/ItemCardSkeleton';
import Pagination from '../components/Pagination';
import { fetchItems } from '../features/items/itemsSlice';
import { fetchFavoriteIds } from '../features/favorites/favoritesSlice';

const DEFAULT_FILTERS = {
  search: '',
  category: '',
  location: '',
  minPrice: '',
  maxPrice: '',
  sort: 'newest',
  page: 1,
  lat: '',
  lng: '',
  radiusKm: '',
};

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
];

const Browse = () => {
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => ({
    ...DEFAULT_FILTERS,
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
  }));
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const dispatch = useDispatch();
  const { list, pagination, listStatus } = useSelector((state) => state.items);
  const { items: categories } = useSelector((state) => state.categories);
  const { user } = useSelector((state) => state.auth);

  // The header search bar and category tabs navigate here with query params.
  const urlSearch = searchParams.get('search') || '';
  const urlCategory = searchParams.get('category') || '';
  useEffect(() => {
    setFilters((prev) => ({ ...prev, search: urlSearch, category: urlCategory, page: 1 }));
  }, [urlSearch, urlCategory]);

  useEffect(() => {
    if (user) dispatch(fetchFavoriteIds());
  }, [dispatch, user]);

  // Debounce so free-text search / price fields don't fire a request per keystroke.
  useEffect(() => {
    const timeout = setTimeout(() => {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''));
      dispatch(fetchItems(params));
    }, 350);
    return () => clearTimeout(timeout);
  }, [filters, dispatch]);

  const activeCategory = categories.find((c) => c._id === filters.category);
  const isNearSearch = Boolean(filters.lat && filters.lng);
  const hasActiveFilters = Boolean(
    filters.search || filters.category || filters.location || filters.minPrice || filters.maxPrice || isNearSearch
  );
  const heading = filters.search
    ? `Results for "${filters.search}"`
    : activeCategory
      ? activeCategory.name
      : 'All rentals';

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 2xl:px-10 py-6">
      <div className="flex flex-col md:flex-row gap-6">
        <div className={`${showMobileFilters ? 'block' : 'hidden'} md:block w-full md:w-56 lg:w-64 2xl:w-72 shrink-0`}>
          <div className="md:sticky md:top-36">
            <FilterSidebar filters={filters} onChange={setFilters} onReset={() => setFilters(DEFAULT_FILTERS)} />
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="bg-white rounded-2xl border border-gray-200 px-5 py-4 mb-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-xl font-semibold text-gray-900">{heading}</h1>
                <p className="text-sm text-gray-500 mt-0.5">
                  {listStatus === 'loading'
                    ? 'Searching...'
                    : isNearSearch
                      ? `${list.length} rentals near you, closest first`
                      : `${pagination.total} rental${pagination.total === 1 ? '' : 's'} found`}
                </p>
              </div>
              <button
                onClick={() => setShowMobileFilters((s) => !s)}
                className="md:hidden inline-flex items-center gap-1.5 h-10 px-3 rounded-lg border border-gray-300 text-sm font-medium cursor-pointer"
                aria-expanded={showMobileFilters}
              >
                <SlidersHorizontal size={16} /> Filters
              </button>
            </div>

            {!isNearSearch && (
              <div className="flex items-center gap-2 mt-3 overflow-x-auto [scrollbar-width:none]">
                <span className="text-sm font-medium text-gray-700 shrink-0">Sort by</span>
                {SORT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setFilters({ ...filters, sort: opt.value, page: 1 })}
                    aria-pressed={filters.sort === opt.value}
                    className={`shrink-0 px-3 h-8 rounded-full text-sm cursor-pointer transition-colors ${
                      filters.sort === opt.value ? 'bg-brand-600 text-white font-medium' : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 min-[1920px]:grid-cols-6 gap-3 md:gap-4">
            {listStatus === 'loading'
              ? Array.from({ length: 8 }).map((_, i) => <ItemCardSkeleton key={i} />)
              : list.map((item) => <ItemCard key={item._id} item={item} />)}
          </div>

          {listStatus === 'succeeded' && list.length === 0 && (
            <div className="bg-white rounded-2xl border border-gray-200 py-16 text-center">
              <SearchX size={48} strokeWidth={1.5} className="mx-auto text-gray-300" />
              <p className="mt-3 font-semibold text-gray-900">
                {hasActiveFilters ? 'No rentals match your filters' : 'No rentals listed yet'}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                {hasActiveFilters ? 'Try a different keyword or clear some filters.' : 'Be the first to list something.'}
              </p>
              {hasActiveFilters && (
                <button
                  onClick={() => setFilters(DEFAULT_FILTERS)}
                  className="mt-4 px-5 h-10 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Clear all filters
                </button>
              )}
            </div>
          )}

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={(page) => {
              setFilters({ ...filters, page });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />

        </div>
      </div>
    </div>
  );
};

export default Browse;

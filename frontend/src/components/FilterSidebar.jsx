import { useState } from 'react';
import { useSelector } from 'react-redux';
import { LocateFixed, X } from 'lucide-react';
import { getCategoryIcon } from '../utils/categoryIcons';

const inputClass =
  'w-full h-10 px-3 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 disabled:bg-gray-50 disabled:text-gray-400';

const Section = ({ title, children }) => (
  <div className="py-4 border-b border-gray-100 last:border-0">
    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3 font-sans">{title}</h3>
    {children}
  </div>
);

const FilterSidebar = ({ filters, onChange, onReset }) => {
  const { items: categories } = useSelector((state) => state.categories);
  const [locating, setLocating] = useState(false);
  const isNearActive = Boolean(filters.lat && filters.lng);

  const update = (patch) => onChange({ ...filters, ...patch, page: 1 });
  const handleField = (field) => (e) => update({ [field]: e.target.value });

  const handleNearMe = () => {
    if (isNearActive) {
      update({ lat: '', lng: '' });
      return;
    }
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        update({ lat: position.coords.latitude, lng: position.coords.longitude, radiusKm: filters.radiusKm || 25 });
        setLocating(false);
      },
      () => {
        alert('Could not get your location. Check browser location permissions.');
        setLocating(false);
      }
    );
  };

  return (
    <aside className="bg-white rounded-2xl border border-gray-200 px-5 py-2" aria-label="Filters">
      <div className="flex items-center justify-between py-3 border-b border-gray-100">
        <h2 className="text-base font-bold text-gray-900">Filters</h2>
        <button onClick={onReset} className="text-xs font-semibold text-brand-600 hover:underline cursor-pointer">
          Clear all
        </button>
      </div>

      <Section title="Keyword">
        <label htmlFor="filter-search" className="sr-only">
          Keyword
        </label>
        <input
          id="filter-search"
          type="search"
          value={filters.search}
          onChange={handleField('search')}
          disabled={isNearActive}
          placeholder={isNearActive ? 'Off while searching near you' : 'e.g. MacBook'}
          className={inputClass}
        />
      </Section>

      <Section title="Category">
        <div className="space-y-1">
          <label className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-sm cursor-pointer hover:bg-gray-50">
            <input
              type="radio"
              name="category"
              checked={!filters.category}
              onChange={() => update({ category: '' })}
              className="accent-brand-600"
            />
            All categories
          </label>
          {categories.map((cat) => {
            const Icon = getCategoryIcon(cat.slug);
            return (
              <label
                key={cat._id}
                className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-sm cursor-pointer hover:bg-gray-50"
              >
                <input
                  type="radio"
                  name="category"
                  checked={filters.category === cat._id}
                  onChange={() => update({ category: cat._id })}
                  className="accent-brand-600"
                />
                <Icon size={16} className="text-gray-400" />
                {cat.name}
              </label>
            );
          })}
        </div>
      </Section>

      <Section title="Price per day (₹)">
        <div className="flex items-center gap-2">
          <input
            type="number"
            min="0"
            aria-label="Minimum price"
            value={filters.minPrice}
            onChange={handleField('minPrice')}
            placeholder="Min"
            className={inputClass}
          />
          <span className="text-gray-400">–</span>
          <input
            type="number"
            min="0"
            aria-label="Maximum price"
            value={filters.maxPrice}
            onChange={handleField('maxPrice')}
            placeholder="Max"
            className={inputClass}
          />
        </div>
      </Section>

      <Section title="Location">
        <label htmlFor="filter-location" className="sr-only">
          City
        </label>
        <input
          id="filter-location"
          type="text"
          value={filters.location}
          onChange={handleField('location')}
          placeholder="City"
          className={inputClass}
        />
        <button
          onClick={handleNearMe}
          disabled={locating}
          className={`mt-2 w-full h-10 inline-flex items-center justify-center gap-2 rounded-lg text-sm font-semibold cursor-pointer transition-colors disabled:opacity-60 ${
            isNearActive ? 'bg-gray-900 text-white hover:bg-gray-800' : 'bg-brand-600 text-white hover:bg-brand-700'
          }`}
        >
          {isNearActive ? <X size={16} /> : <LocateFixed size={16} />}
          {locating ? 'Detecting...' : isNearActive ? 'Near me — clear' : 'Search near me'}
        </button>
        {isNearActive && (
          <select
            aria-label="Search radius"
            value={filters.radiusKm || 25}
            onChange={handleField('radiusKm')}
            className={`${inputClass} mt-2`}
          >
            {[5, 10, 25, 50, 100].map((km) => (
              <option key={km} value={km}>
                Within {km} km
              </option>
            ))}
          </select>
        )}
      </Section>
    </aside>
  );
};

export default FilterSidebar;

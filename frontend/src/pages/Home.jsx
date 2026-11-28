import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Search, Banknote, Wallet, CalendarCheck, MessageCircle, ArrowRight, Sparkles } from 'lucide-react';
import { getCategoryIcon } from '../utils/categoryIcons';

const POPULAR_SEARCHES = ['MacBook', 'DSLR', 'Mountain bike', 'iPhone', 'Drill'];

const TRUST_POINTS = [
  { icon: Banknote, title: 'Cash on delivery', text: 'Pay in cash when you get the item' },
  { icon: Wallet, title: 'Refundable deposit', text: 'Deposit returned on cancellation' },
  { icon: CalendarCheck, title: 'Rent by the day', text: 'Pick exactly the dates you need' },
  { icon: MessageCircle, title: 'Chat with owners', text: 'Ask questions before you book' },
];

const CONTAINER = 'w-full px-4 sm:px-6 lg:px-8 2xl:px-10';

const Home = () => {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { items: categories } = useSelector((state) => state.categories);
  const { user } = useSelector((state) => state.auth);

  const goSearch = (term) => navigate(term ? `/browse?search=${encodeURIComponent(term)}` : '/browse');

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-ink-900 via-ink-800 to-brand-900 text-white">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-brand-600/30 blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-32 -left-20 w-96 h-96 rounded-full bg-amber-400/20 blur-3xl" aria-hidden="true" />

        <div className={`relative ${CONTAINER} py-16 md:py-24 grid md:grid-cols-2 gap-12 items-center`}>
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-white/10 border border-white/20 px-3 py-1.5 rounded-full">
              <Sparkles size={14} className="text-amber-400" /> Rent smarter, own less
            </span>
            <h1 className="mt-5 text-4xl md:text-6xl font-bold leading-[1.05] tracking-tight">
              Why buy it when you can <span className="text-amber-400">rent it?</span>
            </h1>
            <p className="mt-5 text-lg text-white/75 max-w-lg">
              Laptops, cameras, bikes and more from people near you — by the day, with a refundable deposit.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                goSearch(query.trim());
              }}
              className="mt-8 flex max-w-lg bg-white rounded-xl p-1.5 shadow-2xl"
              role="search"
            >
              <label htmlFor="hero-search" className="sr-only">
                What do you want to rent?
              </label>
              <input
                id="hero-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="What do you want to rent?"
                className="flex-1 min-w-0 px-4 text-gray-900 text-base bg-transparent focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 h-12 rounded-lg bg-brand-600 hover:bg-brand-700 font-semibold cursor-pointer transition-colors"
              >
                <Search size={18} /> Search
              </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-white/60">Popular:</span>
              {POPULAR_SEARCHES.map((term) => (
                <button
                  key={term}
                  onClick={() => goSearch(term)}
                  className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 cursor-pointer transition-colors"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>

          {/* Capped width so the tiles stay card-sized on very wide screens */}
          <div className="hidden md:grid grid-cols-3 gap-4 w-full max-w-xl justify-self-end">
            {categories.slice(0, 6).map((cat, i) => {
              const Icon = getCategoryIcon(cat.slug);
              return (
                // The stagger offset lives on this wrapper so the card's hover transform doesn't cancel it.
                <div key={cat._id} className={i === 1 || i === 4 ? 'translate-y-6' : ''}>
                  <Link
                    to={`/browse?category=${cat._id}`}
                    aria-label={`Browse ${cat.name} rentals`}
                    className={`hero-tile aspect-square rounded-2xl flex flex-col items-center justify-center gap-2 shadow-lg ${
                      i % 2 === 0
                        ? 'hero-tile--glass bg-white/10 border border-white/15'
                        : 'hero-tile--light bg-white text-ink-900 border border-transparent'
                    }`}
                  >
                    <Icon
                      size={40}
                      strokeWidth={1.5}
                      className={`hero-tile__icon ${i % 2 === 0 ? 'text-amber-400' : 'text-brand-600'}`}
                    />
                    <span className="hero-tile__name text-sm font-semibold">{cat.name}</span>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="bg-white border-b border-gray-200">
        <div className={`${CONTAINER} py-10 grid grid-cols-2 md:grid-cols-4 gap-6`}>
          {TRUST_POINTS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-start gap-3">
              <span className="w-11 h-11 shrink-0 rounded-xl bg-ink-900 text-amber-400 flex items-center justify-center">
                <Icon size={22} />
              </span>
              <div>
                <p className="font-bold text-gray-900">{title}</p>
                <p className="text-sm text-gray-500">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Owner CTA */}
      <section className={`${CONTAINER} py-14`}>
        <div className="relative overflow-hidden rounded-3xl bg-brand-600 text-white px-8 py-12 md:px-14 md:flex items-center justify-between gap-8">
          <div className="absolute -right-10 -top-10 w-64 h-64 rounded-full bg-white/10" aria-hidden="true" />
          <div className="relative">
            <h2 className="text-3xl md:text-4xl font-bold">Got something sitting idle?</h2>
            <p className="mt-2 text-white/85 text-lg">List it in two minutes and start earning from things you rarely use.</p>
          </div>
          <Link
            to={user ? '/items/new' : '/register'}
            className="relative mt-6 md:mt-0 shrink-0 inline-flex items-center gap-2 px-7 h-14 rounded-xl bg-white text-brand-700 font-bold text-lg hover:bg-amber-50 transition-colors"
          >
            Start earning <ArrowRight size={20} />
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;

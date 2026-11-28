import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  Search,
  Heart,
  MessageCircle,
  User,
  ChevronDown,
  LayoutDashboard,
  ShieldCheck,
  LogOut,
  Plus,
} from 'lucide-react';
import { logoutUser } from '../features/auth/authSlice';
import { fetchCategories } from '../features/categories/categoriesSlice';
import { getCategoryIcon } from '../utils/categoryIcons';

const Navbar = () => {
  const { user } = useSelector((state) => state.auth);
  const { conversations } = useSelector((state) => state.chat);
  const { items: categories } = useSelector((state) => state.categories);
  const totalUnread = conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('search') || '');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const term = query.trim();
    navigate(term ? `/browse?search=${encodeURIComponent(term)}` : '/browse');
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await dispatch(logoutUser());
    toast.success('Logged out');
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-40 shadow-md">
      <div className="bg-ink-900 text-white">
        <div className="w-full px-4 sm:px-6 lg:px-8 2xl:px-10 py-3 flex flex-wrap items-center gap-3 md:gap-6">
          <Link to="/" className="font-display text-2xl font-bold tracking-tight shrink-0" aria-label="RentIt home">
            Rent<span className="text-amber-400">It</span>
          </Link>

          <form onSubmit={handleSearch} className="order-last md:order-none w-full md:w-auto md:flex-1 flex" role="search">
            <label htmlFor="global-search" className="sr-only">
              Search rentals
            </label>
            <input
              id="global-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search laptops, bikes, cameras..."
              className="flex-1 min-w-0 h-11 px-4 rounded-l-lg text-gray-900 bg-white text-base focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              type="submit"
              aria-label="Search"
              className="h-11 px-5 rounded-r-lg bg-amber-400 hover:bg-amber-300 text-ink-900 cursor-pointer transition-colors"
            >
              <Search size={20} strokeWidth={2.5} />
            </button>
          </form>

          <nav className="ml-auto flex items-center gap-1 md:gap-2" aria-label="Account">
            <Link
              to={user ? '/items/new' : '/login'}
              className="hidden sm:inline-flex items-center gap-1.5 h-10 px-3 rounded-lg bg-brand-600 hover:bg-brand-700 text-sm font-semibold transition-colors"
            >
              <Plus size={18} /> List an item
            </Link>

            {user && (
              <>
                <Link
                  to="/dashboard?tab=favorites"
                  aria-label="Favorites"
                  className="w-10 h-10 inline-flex items-center justify-center rounded-lg hover:bg-white/10 transition-colors"
                >
                  <Heart size={22} />
                </Link>
                <Link
                  to="/messages"
                  aria-label={totalUnread ? `Messages, ${totalUnread} unread` : 'Messages'}
                  className="relative w-10 h-10 inline-flex items-center justify-center rounded-lg hover:bg-white/10 transition-colors"
                >
                  <MessageCircle size={22} />
                  {totalUnread > 0 && (
                    <span className="absolute top-1 right-1 min-w-4 h-4 px-1 text-[10px] font-bold bg-amber-400 text-ink-900 rounded-full flex items-center justify-center">
                      {totalUnread}
                    </span>
                  )}
                </Link>
              </>
            )}

            {user ? (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  className="h-10 inline-flex items-center gap-1.5 px-2 rounded-lg hover:bg-white/10 cursor-pointer transition-colors"
                >
                  <span className="w-7 h-7 rounded-full bg-amber-400 text-ink-900 font-bold text-sm flex items-center justify-center">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden md:block text-sm font-semibold">{user.name.split(' ')[0]}</span>
                  <ChevronDown size={16} />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-52 bg-white text-gray-800 rounded-xl shadow-xl border border-gray-100 py-2 overflow-hidden"
                  >
                    <Link
                      to="/dashboard"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-gray-50"
                    >
                      <LayoutDashboard size={18} className="text-gray-500" /> Dashboard
                    </Link>
                    <Link
                      to="/items/new"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="sm:hidden flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-gray-50"
                    >
                      <Plus size={18} className="text-gray-500" /> List an item
                    </Link>
                    {user.role === 'admin' && (
                      <Link
                        to="/admin"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-gray-50"
                      >
                        <ShieldCheck size={18} className="text-gray-500" /> Admin panel
                      </Link>
                    )}
                    <div className="border-t border-gray-100 my-1" />
                    <button
                      onClick={handleLogout}
                      role="menuitem"
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <LogOut size={18} /> Log out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="h-10 inline-flex items-center gap-1.5 px-4 rounded-lg bg-white text-ink-900 text-sm font-bold hover:bg-gray-100 transition-colors"
              >
                <User size={18} /> Login
              </Link>
            )}
          </nav>
        </div>
      </div>

      <div className="bg-ink-800 text-white/90">
        <div className="w-full px-4 sm:px-6 lg:px-8 2xl:px-10 flex gap-1 overflow-x-auto text-sm [scrollbar-width:none]">
          <Link to="/browse" className="shrink-0 px-3 py-2.5 font-semibold hover:text-amber-300 transition-colors">
            All rentals
          </Link>
          {categories.map((cat) => {
            const Icon = getCategoryIcon(cat.slug);
            return (
              <Link
                key={cat._id}
                to={`/browse?category=${cat._id}`}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2.5 hover:text-amber-300 transition-colors"
              >
                <Icon size={16} /> {cat.name}
              </Link>
            );
          })}
        </div>
      </div>
    </header>
  );
};

export default Navbar;

import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';

const Footer = () => {
  const { items: categories } = useSelector((state) => state.categories);
  const { user } = useSelector((state) => state.auth);

  return (
    <footer className="bg-ink-950 text-white/70 mt-16">
      <div className="w-full px-4 sm:px-6 lg:px-8 2xl:px-10 py-12 grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
        <div className="col-span-2 md:col-span-1">
          <Link to="/" className="font-display text-2xl font-bold text-white">
            Rent<span className="text-amber-400">It</span>
          </Link>
          <p className="mt-3 max-w-xs leading-relaxed">
            Rent what you need, earn from what you own. A community marketplace for everyday things.
          </p>
        </div>

        <div>
          <h3 className="text-white font-sans font-bold mb-3">Categories</h3>
          <ul className="space-y-2">
            {categories.slice(0, 6).map((cat) => (
              <li key={cat._id}>
                <Link to={`/browse?category=${cat._id}`} className="hover:text-amber-300 transition-colors">
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-white font-sans font-bold mb-3">Renting</h3>
          <ul className="space-y-2">
            <li><Link to="/browse" className="hover:text-amber-300 transition-colors">Browse rentals</Link></li>
            <li><Link to="/dashboard?tab=bookings" className="hover:text-amber-300 transition-colors">My bookings</Link></li>
            <li><Link to="/dashboard?tab=favorites" className="hover:text-amber-300 transition-colors">Favorites</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-white font-sans font-bold mb-3">Owners</h3>
          <ul className="space-y-2">
            <li>
              <Link to={user ? '/items/new' : '/register'} className="hover:text-amber-300 transition-colors">
                List an item
              </Link>
            </li>
            <li><Link to="/dashboard?tab=requests" className="hover:text-amber-300 transition-colors">Booking requests</Link></li>
            <li><Link to="/messages" className="hover:text-amber-300 transition-colors">Messages</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <p className="w-full px-4 sm:px-6 lg:px-8 2xl:px-10 py-5 text-xs text-white/50">
          © {new Date().getFullYear()} RentIt. All rights reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;

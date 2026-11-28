import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import AuthLoading from './AuthLoading';

// For /login and /register: logged-in users are sent on to the app instead.
const GuestRoute = () => {
  const { user, bootstrapped } = useSelector((state) => state.auth);
  const location = useLocation();

  if (!bootstrapped) return <AuthLoading />;
  if (user) return <Navigate to={location.state?.from?.pathname || '/home'} replace />;

  return <Outlet />;
};

export default GuestRoute;

import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import AuthLoading from './AuthLoading';

// "/" and unknown URLs: send to the app when logged in, otherwise to login.
const RootRedirect = () => {
  const { user, bootstrapped } = useSelector((state) => state.auth);

  if (!bootstrapped) return <AuthLoading />;
  return <Navigate to={user ? '/home' : '/login'} replace />;
};

export default RootRedirect;

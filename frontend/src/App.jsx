import { useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AIChatWidget from './components/AIChatWidget';
import ProtectedRoute from './routes/ProtectedRoute';
import GuestRoute from './routes/GuestRoute';
import RootRedirect from './routes/RootRedirect';
import Home from './pages/Home';
import Browse from './pages/Browse';
import ItemDetail from './pages/ItemDetail';
import CreateItem from './pages/CreateItem';
import EditItem from './pages/EditItem';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import Admin from './pages/Admin';
import Messages from './pages/Messages';
import Checkout from './pages/Checkout';
import BookingConfirmation from './pages/BookingConfirmation';
import { connectSocket, disconnectSocket } from './api/socket';
import { getAccessToken } from './api/axiosInstance';
import { messageReceived, conversationPreviewUpdated, fetchConversations } from './features/chat/chatSlice';

function App() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  useEffect(() => {
    if (!user) {
      disconnectSocket();
      return;
    }

    dispatch(fetchConversations());

    const socket = connectSocket(getAccessToken());
    socket.on('newMessage', (message) => dispatch(messageReceived(message)));
    socket.on('conversationUpdated', (payload) => dispatch(conversationPreviewUpdated(payload)));

    return () => {
      socket.off('newMessage');
      socket.off('conversationUpdated');
    };
  }, [user, dispatch]);

  return (
    <div className="min-h-dvh flex flex-col bg-canvas">
      <Navbar />
      <main className="flex-1">
      <Routes>
        <Route path="/" element={<RootRedirect />} />

        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/home" element={<Home />} />
          <Route path="/browse" element={<Browse />} />
          <Route path="/items/new" element={<CreateItem />} />
          <Route path="/items/:id" element={<ItemDetail />} />
          <Route path="/items/:id/edit" element={<EditItem />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/checkout/:itemId" element={<Checkout />} />
          <Route path="/bookings/:id/confirmation" element={<BookingConfirmation />} />
        </Route>

        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route path="/admin" element={<Admin />} />
        </Route>

        <Route path="*" element={<RootRedirect />} />
      </Routes>
      </main>
      <Footer />
      <AIChatWidget />
    </div>
  );
}

export default App;

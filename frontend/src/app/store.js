import { combineReducers, configureStore } from '@reduxjs/toolkit';
import authReducer, { logoutUser, sessionExpired } from '../features/auth/authSlice';
import itemsReducer from '../features/items/itemsSlice';
import categoriesReducer from '../features/categories/categoriesSlice';
import bookingsReducer from '../features/bookings/bookingsSlice';
import adminReducer from '../features/admin/adminSlice';
import reviewsReducer from '../features/reviews/reviewsSlice';
import favoritesReducer from '../features/favorites/favoritesSlice';
import chatReducer from '../features/chat/chatSlice';
import aiReducer from '../features/ai/aiSlice';

const appReducer = combineReducers({
    auth: authReducer,
    items: itemsReducer,
    categories: categoriesReducer,
    bookings: bookingsReducer,
    admin: adminReducer,
    reviews: reviewsReducer,
    favorites: favoritesReducer,
    chat: chatReducer,
    ai: aiReducer,
});

const SESSION_END_ACTIONS = [logoutUser.fulfilled.type, logoutUser.rejected.type, sessionExpired.type];

// On logout or session expiry, drop the previous user's data (bookings, chats,
// favorites, ...). Auth is kept so its own reducer clears the user without
// resetting "bootstrapped"; categories are public data.
const rootReducer = (state, action) => {
  if (SESSION_END_ACTIONS.includes(action.type)) {
    return appReducer({ auth: state?.auth, categories: state?.categories }, action);
  }
  return appReducer(state, action);
};

export const store = configureStore({
  reducer: rootReducer,
});

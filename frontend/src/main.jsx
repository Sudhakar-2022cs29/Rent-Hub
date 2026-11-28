import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import './index.css'
import App from './App.jsx'
import { store } from './app/store'
import { bootstrapAuth, sessionExpired } from './features/auth/authSlice'
import { setAuthFailureHandler } from './api/axiosInstance'

// Restore a session from the httpOnly refresh cookie, if one exists, before
// the app renders any protected route.
store.dispatch(bootstrapAuth())

// If the refresh cookie is rejected later (expired, revoked), log out on the client too.
setAuthFailureHandler(() => store.dispatch(sessionExpired()))

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
        <Toaster position="top-center" />
      </BrowserRouter>
    </Provider>
  </StrictMode>,
)

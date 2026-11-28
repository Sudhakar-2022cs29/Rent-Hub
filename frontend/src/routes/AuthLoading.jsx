// Shown while the session check on app load is still running, so guarded
// pages never flash before we know whether the user is logged in.
const AuthLoading = () => (
  <div className="flex flex-col items-center justify-center gap-3 py-32" role="status">
    <span className="w-9 h-9 rounded-full border-4 border-brand-100 border-t-brand-600 animate-spin" aria-hidden="true" />
    <span className="text-sm text-gray-500">Checking your session...</span>
  </div>
);

export default AuthLoading;

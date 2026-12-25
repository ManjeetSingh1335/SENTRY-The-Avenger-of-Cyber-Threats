import { useState } from 'react';
import { LogIn, LogOut, Menu, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { ALL_MODULES } from '../../constants/modules';
import { useSentry } from '../../hooks/useSentry';
import SentryEmblem from '../common/SentryEmblem';

export default function TopBar() {
  const { pathname } = useLocation();
  const {
    setMobileNavOpen,
    backendStatus,
    refreshBackendStatus,
    systemSummary,
    authUser,
    login,
    logout,
    alerts,
    notify,
  } = useSentry();

  const [loginOpen, setLoginOpen] = useState(false);
  const [email, setEmail] = useState('admin@sentry.local');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const currentModule =
    ALL_MODULES.find((m) => m.path === pathname) || ALL_MODULES[0];
  const openCount =
    systemSummary?.open_alerts ?? alerts.filter((a) => a.status === 'Open').length;

  const handleBackendCheck = async () => {
    const res = await refreshBackendStatus();
    notify(
      res.connected
        ? 'Backend API connected!'
        : 'Backend API offline — start FastAPI on port 8000.'
    );
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      setPassword('');
      setLoginOpen(false);
    } catch (err) {
      setAuthError(
        err?.response?.data?.detail || 'Login failed. Check credentials and backend status.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-sentry-cape/60 bg-white/95 backdrop-blur-xs">
        <div className="h-1 w-full bg-gradient-to-r from-sentry-gold via-sentry-cream to-sentry-cape" />
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="inline-flex rounded-xl border border-sentry-cape/70 bg-sentry-cape-soft p-2 text-sentry-void hover:bg-sentry-cape/30 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <SentryEmblem size={28} className="hidden sm:block lg:hidden" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-sentry-cape-deep">
                  {currentModule.groupLabel}
                </span>
                <span className="font-bold text-sentry-gold-deep">/</span>
                <span className="text-xs font-extrabold text-sentry-void">
                  {currentModule.name}
                </span>
              </div>
              <p className="hidden text-[11px] text-sentry-cape-deep/85 sm:block">
                SENTRY – THE AVENGER OF CYBER THREATS | {openCount} Open Alerts
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {authUser ? (
              <div className="inline-flex items-center gap-2 rounded-xl border border-sentry-void bg-sentry-cream px-3 py-1.5 text-xs font-bold text-sentry-void">
                <span>
                  {authUser.email}{' '}
                  <span className="rounded bg-sentry-void px-1.5 py-0.5 font-mono text-[10px] uppercase text-sentry-gold">
                    {authUser.role}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={logout}
                  title="Sign out"
                  className="rounded p-0.5 text-sentry-void hover:bg-sentry-gold"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setLoginOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sentry-void bg-sentry-gold px-3 py-1.5 text-xs font-bold text-sentry-void transition hover:bg-sentry-gold-light"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleBackendCheck}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sentry-cape bg-sentry-cape-soft px-3 py-1.5 text-xs font-bold text-sentry-cape-deep transition hover:bg-sentry-cape/30"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-sentry-cape-deep" />
              <span>
                {backendStatus.connected ? 'API: Live' : 'API: Offline'}
              </span>
              <RefreshCw className="h-3 w-3 text-sentry-cape-deep" />
            </button>
          </div>
        </div>
      </header>

      {loginOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-sentry-void/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border-2 border-sentry-void bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-sentry-cape/50 pb-3">
              <div className="flex items-center gap-2.5">
                <SentryEmblem size={30} />
                <div>
                  <h2 className="text-sm font-black text-sentry-void">
                    Sign In to SENTRY API
                  </h2>
                  <p className="text-[11px] text-sentry-cape-deep">
                    JWT Authentication &amp; RBAC Session
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLoginOpen(false)}
                className="rounded-lg border border-sentry-cape/50 p-1 text-sentry-void hover:bg-sentry-cape-soft"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleLoginSubmit} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-sentry-void">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-sentry-cape/60 bg-sentry-cape-soft/40 px-3 py-2 text-sentry-void focus:border-sentry-gold focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-sentry-void">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your SENTRY password"
                  className="mt-1 w-full rounded-xl border border-sentry-cape/60 bg-sentry-cape-soft/40 px-3 py-2 text-sentry-void focus:border-sentry-gold focus:bg-white focus:outline-none"
                />
              </div>

              {authError && (
                <p className="rounded-xl border border-sentry-void bg-sentry-cream px-3 py-2 font-semibold text-sentry-void">
                  {authError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setLoginOpen(false)}
                  className="rounded-xl border border-sentry-cape px-3.5 py-2 font-bold text-sentry-cape-deep hover:bg-sentry-cape-soft"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl border border-sentry-void bg-sentry-gold px-4 py-2 font-bold text-sentry-void hover:bg-sentry-gold-light disabled:opacity-60"
                >
                  {submitting ? 'Signing In...' : 'Authenticate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

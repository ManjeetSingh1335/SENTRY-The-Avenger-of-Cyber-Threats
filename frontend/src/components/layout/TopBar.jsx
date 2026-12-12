import { Menu, RefreshCw, ShieldCheck } from 'lucide-react';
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
    alerts,
    notify,
  } = useSentry();

  const currentModule =
    ALL_MODULES.find((m) => m.path === pathname) || ALL_MODULES[0];
  const openCount = alerts.filter((a) => a.status === 'Open').length;

  const handleBackendCheck = async () => {
    const res = await refreshBackendStatus();
    notify(
      res.connected
        ? 'Backend API connected!'
        : 'Backend API offline — connect FastAPI in Stage 3.'
    );
  };

  return (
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
  );
}

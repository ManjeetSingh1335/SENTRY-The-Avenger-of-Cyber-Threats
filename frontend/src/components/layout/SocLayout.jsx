import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { Outlet, useLocation } from 'react-router-dom';
import { useSentry } from '../../hooks/useSentry';
import Sidebar from './Sidebar';
import TopBar from './TopBar';

export default function SocLayout() {
  const { pathname } = useLocation();
  const { toast, setToast } = useSentry();

  return (
    <div className="flex min-h-screen bg-white text-sentry-void">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col bg-gradient-to-br from-sentry-aura via-white to-sentry-cape-soft/75">
        <TopBar />

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-5 sm:px-6">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-2xl border-2 border-sentry-gold bg-sentry-void px-4 py-3 text-xs font-bold text-white shadow-lg"
          >
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-sentry-cape" />
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="rounded-lg border border-sentry-gold/50 bg-white/10 p-1 text-white hover:bg-white/20"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

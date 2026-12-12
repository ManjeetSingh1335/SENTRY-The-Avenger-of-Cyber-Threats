import { useMemo, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BellRing,
  BookOpenCheck,
  Bot,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Database,
  FlaskConical,
  Gauge,
  Network,
  Search,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Swords,
  Terminal,
  X,
} from 'lucide-react';
import { MODULE_GROUPS } from '../../constants/modules';
import { useSentry } from '../../hooks/useSentry';
import SentryEmblem from '../common/SentryEmblem';
import sentryVoidImg from '../../assets/sentry-void.jpg';

const ICON_MAP = {
  ShieldAlert,
  Activity,
  BellRing,
  Cpu,
  Network,
  BookOpenCheck,
  Bot,
  Swords,
  Terminal,
  Gauge,
  ShieldCheck,
  BarChart3,
  FlaskConical,
  Database,
  Settings2,
};

export default function Sidebar() {
  const {
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileNavOpen,
    setMobileNavOpen,
  } = useSentry();
  const [query, setQuery] = useState('');

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return MODULE_GROUPS;
    return MODULE_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.badge.toLowerCase().includes(q)
      ),
    })).filter((group) => group.items.length > 0);
  }, [query]);

  const navContent = (
    <div className="flex h-full flex-col border-r border-sentry-cape/60 bg-white">
      <div className="flex items-center justify-between border-b border-sentry-gold/60 bg-gradient-to-r from-sentry-aura via-white to-sentry-cape-soft px-3 py-3.5">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <SentryEmblem size={38} className="shrink-0 drop-shadow-xs" />
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-black tracking-tight text-sentry-void">
                SENTRY
              </p>
              <p className="truncate font-mono text-[10px] font-bold uppercase tracking-wider text-sentry-cape-deep">
                Avenger of Threats
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setSidebarCollapsed((c) => !c)}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden rounded-lg border border-sentry-cape/60 bg-white p-1.5 text-sentry-void hover:bg-sentry-cape-soft lg:inline-flex"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="rounded-lg border border-sentry-cape/60 bg-white p-1.5 text-sentry-void hover:bg-sentry-cape-soft lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {!sidebarCollapsed && (
        <div className="border-b border-sentry-cape-soft px-3 py-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-sentry-cape-deep" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter 15 modules..."
              className="w-full rounded-xl border border-sentry-cape/50 bg-sentry-cape-soft/50 py-1.5 pl-8 pr-3 text-xs text-sentry-void placeholder:text-sentry-cape-deep/75 focus:border-sentry-gold focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      )}

      <nav className="flex-1 space-y-4 overflow-y-auto px-2.5 py-3">
        {filteredGroups.map((group) => (
          <div key={group.id}>
            {!sidebarCollapsed && (
              <p className="mb-1.5 px-2 font-mono text-[10px] font-bold uppercase tracking-widest text-sentry-cape-deep">
                {group.label}
              </p>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = ICON_MAP[item.icon] || ShieldAlert;
                return (
                  <NavLink
                    key={item.id}
                    to={item.path}
                    end={item.path === '/'}
                    onClick={() => setMobileNavOpen(false)}
                    title={sidebarCollapsed ? item.name : undefined}
                    className={({ isActive }) =>
                      `group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                        isActive
                          ? 'border border-sentry-void bg-sentry-gold text-sentry-void shadow-xs'
                          : 'border border-transparent text-sentry-void hover:border-sentry-cape/60 hover:bg-sentry-cape-soft/70'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="flex min-w-0 items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" />
                          {!sidebarCollapsed && (
                            <span className="truncate">{item.name}</span>
                          )}
                        </span>
                        {!sidebarCollapsed && (
                          <span
                            className={`rounded-md px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                              isActive
                                ? 'bg-sentry-void text-white'
                                : 'bg-sentry-cape-soft text-sentry-cape-deep'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {!sidebarCollapsed && (
        <div className="overflow-hidden bg-white">
          <img
            src={sentryVoidImg}
            alt="SENTRY"
            className="block h-auto w-full object-cover"
          />
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside
        className={`hidden shrink-0 transition-all duration-200 lg:block ${
          sidebarCollapsed ? 'w-20' : 'w-72'
        }`}
      >
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-sentry-void/35 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw]">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}

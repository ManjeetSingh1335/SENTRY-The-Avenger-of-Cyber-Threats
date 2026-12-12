import { useState } from 'react';
import { RefreshCw, Settings2 } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import { EmptyState, SuccessBanner } from '../components/common/StateViews';
import StatusBadge from '../components/common/StatusBadge';
import { useSentry } from '../hooks/useSentry';

export default function SettingsAuditPage() {
  const { backendStatus, refreshBackendStatus, auditLogs } = useSentry();
  const [notice, setNotice] = useState(null);

  return (
    <div className="space-y-5">
      <PageHeader
        title="System Settings & Audit Logs"
        subtitle="Environment endpoints (no secrets exposed), RBAC status, and audit trail."
        badge="READY"
        actions={
          <button
            type="button"
            onClick={async () => {
              const res = await refreshBackendStatus();
              setNotice(
                res.connected
                  ? 'Backend API health endpoint responded OK.'
                  : 'Backend API offline (connects in Stage 3).'
              );
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sentry-void bg-sentry-gold px-3.5 py-2 text-xs font-bold text-sentry-void hover:bg-sentry-gold-light"
          >
            <RefreshCw className="h-4 w-4" />
            Probe Backend Health
          </button>
        }
      />

      <SuccessBanner message={notice} onDismiss={() => setNotice(null)} />

      <div className="rounded-2xl border border-sentry-cape/60 bg-white p-4 text-xs space-y-2">
        <div className="flex items-center gap-2">
          <Settings2 className="h-4 w-4 text-sentry-cape-deep" />
          <h2 className="text-sm font-extrabold text-sentry-void">
            API &amp; Security Posture
          </h2>
        </div>
        <p className="text-sentry-void">
          API Base URL:{' '}
          <code className="rounded border border-sentry-cape/60 bg-sentry-cape-soft px-1.5 py-0.5 font-mono text-sentry-cape-deep">
            {import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1'}
          </code>
        </p>
        <p className="text-sentry-void">
          Backend Connection:{' '}
          <StatusBadge
            label={backendStatus.connected ? 'Connected' : 'Offline'}
            variant={backendStatus.connected ? 'Solid' : 'Blue'}
          />
        </p>
        <p className="text-sentry-cape-deep">
          All LLM API keys and JWT signing secrets remain exclusively in backend
          environment variables.
        </p>
      </div>

      <div className="rounded-2xl border border-sentry-cape/60 bg-white p-4">
        <h2 className="mb-3 text-sm font-extrabold text-sentry-void">
          Audit Log Stream
        </h2>
        {auditLogs.length === 0 ? (
          <EmptyState
            title="No audit log entries yet"
            description="Actions performed by authenticated operators will be recorded in PostgreSQL starting in Stage 3."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-sentry-cape/60 bg-sentry-cape-soft font-mono text-[11px] uppercase text-sentry-cape-deep">
                  <th className="px-3 py-2">ID</th>
                  <th className="px-3 py-2">Timestamp</th>
                  <th className="px-3 py-2">Actor</th>
                  <th className="px-3 py-2">Action</th>
                  <th className="px-3 py-2">Target</th>
                  <th className="px-3 py-2">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sentry-cape-soft">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-3 py-2 font-mono font-bold">{log.id}</td>
                    <td className="px-3 py-2 font-mono text-sentry-cape-deep">
                      {log.timestamp}
                    </td>
                    <td className="px-3 py-2 font-mono">{log.actor}</td>
                    <td className="px-3 py-2 font-mono font-bold">{log.action}</td>
                    <td className="px-3 py-2">{log.target}</td>
                    <td className="px-3 py-2">
                      <StatusBadge label={log.outcome} variant="Blue" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

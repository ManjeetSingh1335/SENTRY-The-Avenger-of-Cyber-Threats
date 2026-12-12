import { useMemo, useState } from 'react';
import { BookOpenCheck, Search } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import { EmptyState } from '../components/common/StateViews';
import StatusBadge from '../components/common/StatusBadge';
import { useSentry } from '../hooks/useSentry';
import { DEMO_THREAT_INTEL } from '../utils/demoData';

export default function ThreatIntelPage() {
  const { refreshBackendStatus, notify } = useSentry();
  const [query, setQuery] = useState('');

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DEMO_THREAT_INTEL;
    return DEMO_THREAT_INTEL.filter(
      (doc) =>
        doc.technique.toLowerCase().includes(q) ||
        doc.source.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Threat Intelligence"
        subtitle="ChromaDB RAG knowledge base: MITRE ATT&CK techniques, behavioral indicators, and SOC runbooks."
        badge="AWAITING KB"
        actions={
          <button
            type="button"
            onClick={async () => {
              const res = await refreshBackendStatus();
              notify(
                res.connected
                  ? 'Knowledge base sync requested.'
                  : 'ChromaDB RAG service connects in Stage 8.'
              );
            }}
            className="rounded-xl border border-sentry-void bg-sentry-gold px-3.5 py-2 text-xs font-bold text-sentry-void hover:bg-sentry-gold-light"
          >
            Sync KB Index
          </button>
        }
      />

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-sentry-cape-deep" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Query MITRE technique ID, indicator, or playbook..."
          className="w-full rounded-xl border border-sentry-cape/60 bg-white py-2 pl-9 pr-3 text-xs text-sentry-void placeholder:text-sentry-cape-deep/75 focus:border-sentry-gold focus:outline-none"
        />
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No threat intelligence documents indexed yet"
          description="Add security playbooks to data/knowledge_base/ and index into ChromaDB in Stage 8."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {items.map((doc) => (
            <div
              key={doc.id}
              className="flex flex-col justify-between rounded-2xl border border-sentry-cape/60 bg-white p-4 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-sentry-cape-deep">
                    {doc.id}
                  </span>
                  <BookOpenCheck className="h-4 w-4 text-sentry-cape-deep" />
                </div>
                <h3 className="mt-2 text-sm font-extrabold text-sentry-void">
                  {doc.technique}
                </h3>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {doc.indicators.map((ind) => (
                    <StatusBadge key={ind} label={ind} variant="Outline" />
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

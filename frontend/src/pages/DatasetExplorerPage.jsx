import { useState } from 'react';
import { CheckCircle2, Database } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import { EmptyState, ErrorState } from '../components/common/StateViews';
import StatusBadge from '../components/common/StatusBadge';
import { useAsyncAction } from '../hooks/useAsyncAction';
import { apiClient } from '../services/apiClient';
import { DEMO_DATASETS } from '../utils/demoData';

export default function DatasetExplorerPage() {
  const { error, run } = useAsyncAction();
  const [datasets] = useState(DEMO_DATASETS);
  const [selectedId, setSelectedId] = useState(null);

  const handleCheckDatasets = () => {
    run(async () => {
      await apiClient.get('/datasets');
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dataset Explorer"
        subtitle="CIC-IDS2017 & UNSW-NB15 provenance tracking, stratified splits, and data-leakage verification."
        badge="AWAITING DATA"
        actions={
          <button
            type="button"
            onClick={handleCheckDatasets}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sentry-void bg-sentry-gold px-3.5 py-2 text-xs font-bold text-sentry-void hover:bg-sentry-gold-light"
          >
            <CheckCircle2 className="h-4 w-4" />
            Refresh Dataset Registry
          </button>
        }
      />

      {error && (
        <ErrorState
          message="Dataset registry API is not active yet (connects in Stage 4)."
          onRetry={handleCheckDatasets}
        />
      )}

      {datasets.length === 0 ? (
        <EmptyState
          title="No datasets ingested yet"
          description="Ingest CIC-IDS2017 or UNSW-NB15 datasets into data/raw/ and register splits in Stage 4."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {datasets.map((ds) => {
            const isSelected = ds.id === selectedId;
            return (
              <button
                key={ds.id}
                type="button"
                onClick={() => setSelectedId(ds.id)}
                className={`rounded-2xl border p-4 text-left transition ${
                  isSelected
                    ? 'border-sentry-void bg-sentry-cream'
                    : 'border-sentry-cape/60 bg-white hover:bg-sentry-cape-soft'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-mono text-xs font-bold">
                    <Database className="h-4 w-4" />
                    {ds.id}
                  </span>
                  <StatusBadge label={`${ds.features} Features`} variant="Blue" />
                </div>
                <h3 className="mt-2 text-sm font-extrabold">{ds.name}</h3>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

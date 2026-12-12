import { useState } from 'react';
import { FlaskConical, Plus } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import {
  EmptyState,
  ErrorState,
  SuccessBanner,
} from '../components/common/StateViews';
import StatusBadge from '../components/common/StatusBadge';
import { useSentry } from '../hooks/useSentry';
import { useAsyncAction } from '../hooks/useAsyncAction';
import { apiClient } from '../services/apiClient';

export default function ExperimentManagerPage() {
  const { experiments, addDemoExperiment } = useSentry();
  const { error, success, run, clear } = useAsyncAction();
  const [pipelineFilter, setPipelineFilter] = useState('ALL');
  const [expName, setExpName] = useState('');
  const [pipelineType, setPipelineType] = useState('Network ML');

  const visible = experiments.filter(
    (e) => pipelineFilter === 'ALL' || e.pipeline === pipelineFilter
  );

  const handleCreate = (e) => {
    e.preventDefault();
    run(async () => {
      const response = await apiClient.post('/experiments', {
        name: expName.trim() || `${pipelineType} Evaluation`,
        pipeline: pipelineType,
      });
      if (response.data) {
        addDemoExperiment(response.data);
        setExpName('');
      }
    }, 'Experiment registered in backend tracker.');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Experiment Manager"
        subtitle="Reproducible experiment tracking for Network ML evasion and AI Investigator prompt-injection benchmarks."
        badge="AWAITING TRACKER"
      />

      {error && (
        <ErrorState message="Experiment tracker API is not active yet (connects in Stage 10)." />
      )}
      <SuccessBanner message={success} onDismiss={clear} />

      <form
        onSubmit={handleCreate}
        className="flex flex-wrap items-end gap-3 rounded-2xl border border-sentry-cape/60 bg-white p-4"
      >
        <div className="min-w-[220px] flex-1">
          <label className="block text-xs font-bold text-sentry-void">
            Experiment Name
          </label>
          <input
            type="text"
            value={expName}
            onChange={(e) => setExpName(e.target.value)}
            placeholder="e.g., Hybrid XGB+IF Epsilon 0.15 Hardening"
            className="mt-1 w-full rounded-xl border border-sentry-cape/60 bg-sentry-cape-soft/50 px-3 py-2 text-xs text-sentry-void focus:border-sentry-gold focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-sentry-void">
            Pipeline
          </label>
          <select
            value={pipelineType}
            onChange={(e) => setPipelineType(e.target.value)}
            className="mt-1 rounded-xl border border-sentry-cape/60 bg-sentry-cape-soft/50 px-3 py-2 text-xs font-semibold text-sentry-void focus:border-sentry-gold focus:outline-none"
          >
            <option value="Network ML">Network ML</option>
            <option value="AI Investigator">AI Investigator</option>
          </select>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl border border-sentry-void bg-sentry-gold px-4 py-2 text-xs font-bold text-sentry-void hover:bg-sentry-gold-light"
        >
          <Plus className="h-4 w-4" />
          Create Experiment
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        {['ALL', 'Network ML', 'AI Investigator'].map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPipelineFilter(p)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
              pipelineFilter === p
                ? 'border-sentry-void bg-sentry-gold text-sentry-void'
                : 'border-sentry-cape/70 bg-white text-sentry-cape-deep hover:bg-sentry-cape-soft'
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="No experiments recorded yet"
          description="Experiment configurations and evaluated results from Stage 10 will appear here."
        />
      ) : (
        <div className="space-y-3">
          {visible.map((exp) => (
            <div
              key={exp.id}
              className="rounded-2xl border border-sentry-cape/60 bg-white p-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FlaskConical className="h-4 w-4 text-sentry-cape-deep" />
                  <span className="font-mono font-bold text-sentry-void">
                    {exp.id}
                  </span>
                  <span className="font-bold text-sentry-void">{exp.name}</span>
                </div>
                <StatusBadge label={exp.status} variant="Solid" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

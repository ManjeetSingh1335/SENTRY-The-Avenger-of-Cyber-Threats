import { useState } from 'react';
import { Swords } from 'lucide-react';
import KpiCard from '../components/common/KpiCard';
import PageHeader from '../components/common/PageHeader';
import {
  ErrorState,
  LoadingState,
  SuccessBanner,
} from '../components/common/StateViews';
import { useAsyncAction } from '../hooks/useAsyncAction';
import { apiClient } from '../services/apiClient';

export default function AdversarialLabPage() {
  const { loading, error, success, run, clear } = useAsyncAction();
  const [epsilon, setEpsilon] = useState(0.1);
  const [constraintCheck, setConstraintCheck] = useState(true);
  const [defenseActive, setDefenseActive] = useState(true);
  const [metrics, setMetrics] = useState(null);

  const handleRunPerturbation = () => {
    run(async () => {
      const response = await apiClient.post('/adversarial/evaluate', {
        epsilon,
        constraint_check: constraintCheck,
        defense_active: defenseActive,
      });
      setMetrics(response.data);
    }, 'Adversarial perturbation sweep completed.');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Adversarial Lab"
        subtitle="Controlled, constraint-aware feature perturbation testing against network ML classifiers (Stage 9 backend)."
        badge="AWAITING LAB"
        actions={
          <button
            type="button"
            onClick={handleRunPerturbation}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sentry-void bg-sentry-gold px-3.5 py-2 text-xs font-bold text-sentry-void hover:bg-sentry-gold-light"
          >
            <Swords className="h-4 w-4" />
            Run Perturbation Sweep
          </button>
        }
      />

      {error && (
        <ErrorState
          message="Adversarial Lab backend endpoint is not active yet (connects in Stage 9)."
          onRetry={handleRunPerturbation}
        />
      )}
      <SuccessBanner message={success} onDismiss={clear} />

      {loading ? (
        <LoadingState message="Running feature perturbation & constraint validation..." />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <KpiCard
              icon={Swords}
              label="Clean Baseline F1"
              value={metrics?.cleanF1 ?? '--'}
              hint="Unperturbed test split"
            />
            <KpiCard
              icon={Swords}
              label="Adversarial F1"
              value={metrics?.advF1 ?? '--'}
              hint={`At perturbation budget ε=${epsilon.toFixed(2)}`}
              highlight
            />
            <KpiCard
              icon={Swords}
              label="Attack Success Rate"
              value={metrics?.asr ?? '--'}
              hint={
                constraintCheck
                  ? 'Domain feature constraints enabled'
                  : 'Unconstrained mode'
              }
              tone="blue"
            />
          </div>

          <div className="rounded-2xl border border-sentry-cape/60 bg-white p-5 space-y-4">
            <h2 className="text-sm font-extrabold text-sentry-void">
              Perturbation Budget &amp; Validation Controls
            </h2>

            <div>
              <div className="flex justify-between text-xs font-bold text-sentry-void">
                <span>Perturbation Magnitude (ε)</span>
                <span className="font-mono">{epsilon.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.02"
                max="0.25"
                step="0.01"
                value={epsilon}
                onChange={(e) => setEpsilon(Number(e.target.value))}
                className="mt-1.5 w-full accent-sentry-gold"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-sentry-cape/60 bg-sentry-cape-soft/60 p-3 font-semibold text-sentry-void">
                <input
                  type="checkbox"
                  checked={constraintCheck}
                  onChange={(e) => setConstraintCheck(e.target.checked)}
                  className="h-4 w-4 accent-sentry-gold"
                />
                Enforce protocol &amp; packet-count feature constraints
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-sentry-cape/60 bg-sentry-cape-soft/60 p-3 font-semibold text-sentry-void">
                <input
                  type="checkbox"
                  checked={defenseActive}
                  onChange={(e) => setDefenseActive(e.target.checked)}
                  className="h-4 w-4 accent-sentry-cape-mid"
                />
                Enable Adversarial Hardening + Range Sanitizer
              </label>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

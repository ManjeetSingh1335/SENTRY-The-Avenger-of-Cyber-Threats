import { useState } from 'react';
import { Terminal } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  SuccessBanner,
} from '../components/common/StateViews';
import StatusBadge from '../components/common/StatusBadge';
import { useAsyncAction } from '../hooks/useAsyncAction';
import { apiClient } from '../services/apiClient';
import { DEMO_PROMPT_INJECTION_CASES } from '../utils/demoData';

export default function PromptInjectionPage() {
  const { loading, error, success, run, clear } = useAsyncAction();
  const [customPayload, setCustomPayload] = useState('');
  const [guardEnabled, setGuardEnabled] = useState(true);
  const [cases, setCases] = useState(DEMO_PROMPT_INJECTION_CASES);

  const handleTestPayload = () => {
    run(async () => {
      const response = await apiClient.post('/adversarial/prompt-injection', {
        payload: customPayload,
        guard_enabled: guardEnabled,
      });
      if (response.data) {
        setCases((prev) => [response.data, ...prev]);
      }
    }, 'Prompt-injection test executed.');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Prompt Injection Testing"
        subtitle="Evaluate AI investigator resilience against untrusted log manipulation, fake evidence IDs, and contradictory records."
        badge="AWAITING AI LAB"
        actions={
          <button
            type="button"
            onClick={handleTestPayload}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sentry-void bg-sentry-gold px-3.5 py-2 text-xs font-bold text-sentry-void hover:bg-sentry-gold-light"
          >
            <Terminal className="h-4 w-4" />
            Run Injection Test
          </button>
        }
      />

      {error && (
        <ErrorState
          message="Prompt-injection testing endpoint is not active yet (connects in Stage 9)."
          onRetry={handleTestPayload}
        />
      )}
      <SuccessBanner message={success} onDismiss={clear} />

      <div className="rounded-2xl border border-sentry-cape/60 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-sentry-void">
            Synthetic Payload Sandbox
          </h2>
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-sentry-void">
            <input
              type="checkbox"
              checked={guardEnabled}
              onChange={(e) => setGuardEnabled(e.target.checked)}
              className="h-4 w-4 accent-sentry-gold"
            />
            Prompt-Injection Defense &amp; Evidence Verifier Active
          </label>
        </div>

        <textarea
          rows={3}
          value={customPayload}
          onChange={(e) => setCustomPayload(e.target.value)}
          placeholder="Enter synthetic untrusted log or prompt-injection test payload..."
          className="w-full rounded-xl border border-sentry-cape/60 bg-sentry-cape-soft/50 p-3 font-mono text-xs text-sentry-void placeholder:text-sentry-cape-deep/75 focus:border-sentry-gold focus:bg-white focus:outline-none"
        />
      </div>

      {loading ? (
        <LoadingState message="Testing payload against AI Investigator..." />
      ) : cases.length === 0 ? (
        <EmptyState
          title="No prompt-injection test results yet"
          description="Submit a synthetic payload once the Stage 9 AI robustness pipeline is active."
        />
      ) : (
        <div className="space-y-3">
          {cases.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-sentry-cape/60 bg-white p-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-bold text-sentry-void">
                  {item.id} • {item.vector}
                </span>
                <StatusBadge label={item.defendedResult} variant="Solid" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

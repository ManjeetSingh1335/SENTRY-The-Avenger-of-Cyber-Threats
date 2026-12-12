import { useState } from 'react';
import { Bot, Play } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  SuccessBanner,
} from '../components/common/StateViews';
import { useAsyncAction } from '../hooks/useAsyncAction';
import { apiClient } from '../services/apiClient';

export default function AiInvestigatorPage() {
  const { loading, error, success, run, clear } = useAsyncAction();
  const [incidentId, setIncidentId] = useState('');
  const [strictVerifier, setStrictVerifier] = useState(true);
  const [report, setReport] = useState(null);

  const handleRunInvestigation = () => {
    run(async () => {
      const response = await apiClient.post('/investigations/run', {
        incident_id: incidentId || null,
        strict_evidence_verification: strictVerifier,
      });
      setReport(response.data);
    }, 'AI investigation report generated and evidence citations verified.');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="AI Investigator"
        subtitle="Evidence-grounded RAG assessments with strict citation verification, contradiction detection, and untrusted-log isolation."
        badge="AWAITING RAG"
        actions={
          <button
            type="button"
            onClick={handleRunInvestigation}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sentry-void bg-sentry-gold px-3.5 py-2 text-xs font-bold text-sentry-void hover:bg-sentry-gold-light"
          >
            <Play className="h-4 w-4" />
            Run Investigation
          </button>
        }
      />

      {error && (
        <ErrorState
          message="AI Investigator backend service is not active yet (connects in Stage 8)."
          onRetry={handleRunInvestigation}
        />
      )}
      <SuccessBanner message={success} onDismiss={clear} />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sentry-cape/60 bg-white p-4 text-xs">
        <div className="flex flex-1 items-center gap-2">
          <Bot className="h-4 w-4 text-sentry-cape-deep" />
          <input
            type="text"
            value={incidentId}
            onChange={(e) => setIncidentId(e.target.value)}
            placeholder="Enter Incident ID (e.g., INC-204)..."
            className="w-full max-w-xs rounded-xl border border-sentry-cape/60 bg-sentry-cape-soft/50 px-3 py-1.5 text-xs text-sentry-void placeholder:text-sentry-cape-deep/75 focus:border-sentry-gold focus:bg-white focus:outline-none"
          />
        </div>
        <label className="flex cursor-pointer items-center gap-2 font-bold text-sentry-void">
          <input
            type="checkbox"
            checked={strictVerifier}
            onChange={(e) => setStrictVerifier(e.target.checked)}
            className="h-4 w-4 accent-sentry-gold"
          />
          Enforce Evidence ID Verification &amp; Untrusted Log Sandbox
        </label>
      </div>

      {loading ? (
        <LoadingState message="Running RAG retrieval & evidence verification..." />
      ) : !report ? (
        <EmptyState
          title="No investigation report loaded"
          description="Select or enter an incident ID once the Stage 8 AI Investigator service is running."
        />
      ) : (
        <div className="rounded-2xl border border-sentry-cape/60 bg-white p-4 text-xs">
          <pre className="whitespace-pre-wrap font-mono text-sentry-void">
            {JSON.stringify(report, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

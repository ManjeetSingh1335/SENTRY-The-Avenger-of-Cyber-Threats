import { useState } from 'react';
import { Save, ShieldCheck } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import { SuccessBanner } from '../components/common/StateViews';
import { useSentry } from '../hooks/useSentry';

export default function DefenseConfigPage() {
  const { defenseConfig, saveDefenseConfig } = useSentry();
  const [draft, setDraft] = useState(defenseConfig);
  const [savedMsg, setSavedMsg] = useState(null);

  const toggle = (key) => {
    setDraft((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = () => {
    saveDefenseConfig(draft);
    setSavedMsg('Defense policies updated and logged.');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Defense Configuration"
        subtitle="Configure network ML input sanitization, adversarial hardening, AI prompt-injection guardrails, and human-approval policy."
        actions={
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sentry-void bg-sentry-gold px-3.5 py-2 text-xs font-bold text-sentry-void hover:bg-sentry-gold-light"
          >
            <Save className="h-4 w-4" />
            Save Policy Config
          </button>
        }
      />

      <SuccessBanner message={savedMsg} onDismiss={() => setSavedMsg(null)} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {[
          {
            key: 'featureRangeValidation',
            title: 'Network Feature Range & Protocol Validation',
            desc: 'Reject impossible packet lengths, negative rates, and protocol flag violations prior to ML scoring.',
          },
          {
            key: 'adversarialTrainingBlend',
            title: 'Adversarially Hardened XGBoost Blend',
            desc: 'Route suspicious traffic through constraint-perturbation hardened classifier weights.',
          },
          {
            key: 'untrustedLogIsolation',
            title: 'Untrusted Log Delimiter Isolation',
            desc: 'Wrap all external network logs in strict untrusted-data boundaries before LLM context assembly.',
          },
          {
            key: 'strictEvidenceIdVerification',
            title: 'Strict Evidence ID Citation Verifier',
            desc: 'Reject investigator outputs referencing fabricated or non-existent PostgreSQL evidence IDs.',
          },
          {
            key: 'requireHumanApprovalForContainment',
            title: 'Require Human Approval for Destructive Actions',
            desc: 'Never isolate hosts or block IPs automatically without explicit SOC analyst confirmation.',
          },
        ].map((item) => (
          <label
            key={item.key}
            className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-sentry-cape/60 bg-white p-4 transition hover:border-sentry-void hover:bg-sentry-aura/60"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-sentry-cape-deep" />
                <span className="text-sm font-extrabold text-sentry-void">
                  {item.title}
                </span>
              </div>
              <p className="text-xs text-sentry-cape-deep">{item.desc}</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(draft[item.key])}
              onChange={() => toggle(item.key)}
              className="mt-1 h-4 w-4 shrink-0 accent-sentry-gold"
            />
          </label>
        ))}

        <div className="rounded-2xl border border-sentry-cape/60 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-bold text-sentry-void">
            <span>Isolation Forest Anomaly Gate Threshold</span>
            <span className="font-mono">
              {Number(draft.anomalyGateThreshold).toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min="0.45"
            max="0.95"
            step="0.01"
            value={draft.anomalyGateThreshold}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                anomalyGateThreshold: Number(e.target.value),
              }))
            }
            className="mt-3 w-full accent-sentry-cape-mid"
          />
          <p className="mt-2 text-xs text-sentry-cape-deep">
            Flows exceeding this anomaly score escalate to Hybrid Review even if
            XGBoost predicts Benign.
          </p>
        </div>
      </div>
    </div>
  );
}

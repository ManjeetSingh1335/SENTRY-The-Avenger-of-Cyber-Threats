import { useState } from 'react';
import { Cpu, Play } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import YellowChartCard from '../components/charts/YellowChartCard';
import KpiCard from '../components/common/KpiCard';
import PageHeader from '../components/common/PageHeader';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/common/StateViews';
import { YELLOW_TOOLTIP_STYLE } from '../constants/chartStyles';
import { useAsyncAction } from '../hooks/useAsyncAction';
import { apiClient } from '../services/apiClient';
import { DEMO_SHAP_FEATURES } from '../utils/demoData';

export default function MlDetectionPage() {
  const { loading, error, run } = useAsyncAction();
  const [xgbWeight, setXgbWeight] = useState(0.6);
  const [ifThreshold, setIfThreshold] = useState(0.7);
  const [prediction, setPrediction] = useState(null);

  const handleScoreFlow = () => {
    run(async () => {
      const response = await apiClient.post('/ml/predict', {
        xgb_weight: xgbWeight,
        iforest_threshold: ifThreshold,
      });
      setPrediction(response.data);
    }, 'Scored flow using backend ML Detection Engine.');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="ML Detection Engine"
        subtitle="Independent XGBoost multi-class probability, Isolation Forest anomaly score, hybrid decision policy, and SHAP explanation."
        badge="AWAITING MODEL"
        actions={
          <button
            type="button"
            onClick={handleScoreFlow}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sentry-void bg-sentry-gold px-3.5 py-2 text-xs font-bold text-sentry-void hover:bg-sentry-gold-light"
          >
            <Play className="h-4 w-4" />
            Run Flow Scoring
          </button>
        }
      />

      {error && (
        <ErrorState
          message="ML prediction endpoint is not active yet (connects in Stages 5–6)."
          onRetry={handleScoreFlow}
        />
      )}

      {loading ? (
        <LoadingState message="Requesting XGBoost + Isolation Forest + SHAP inference..." />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <KpiCard
              icon={Cpu}
              label="XGBoost Probability"
              value={prediction ? `${(prediction.xgbProb * 100).toFixed(0)}%` : '--'}
              hint="Calibrated supervised class confidence"
            />
            <KpiCard
              icon={Cpu}
              label="Isolation Forest Score"
              value={prediction ? `${(prediction.ifScore * 100).toFixed(0)}%` : '--'}
              hint={`Escalation threshold: ${(ifThreshold * 100).toFixed(0)}%`}
              tone="blue"
            />
            <KpiCard
              icon={Cpu}
              label="Hybrid Unified Risk"
              value={prediction ? `${(prediction.hybridRisk * 100).toFixed(0)}%` : '--'}
              hint={prediction?.verdict || 'No flow scored yet'}
              highlight
            />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="rounded-2xl border border-sentry-cape/60 bg-white p-4 shadow-xs">
              <h2 className="text-sm font-extrabold text-sentry-void">
                Hybrid Policy Controls
              </h2>
              <p className="mt-1 text-xs text-sentry-cape-deep">
                Configure weighting between supervised XGBoost and unsupervised
                Isolation Forest while keeping raw scores independent.
              </p>

              <div className="mt-4 space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-bold text-sentry-void">
                    <span>XGBoost Weight</span>
                    <span className="font-mono">{xgbWeight.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.2"
                    max="0.9"
                    step="0.05"
                    value={xgbWeight}
                    onChange={(e) => setXgbWeight(Number(e.target.value))}
                    className="mt-1.5 w-full accent-sentry-gold"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold text-sentry-void">
                    <span>Isolation Forest Threshold</span>
                    <span className="font-mono">{ifThreshold.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.4"
                    max="0.95"
                    step="0.05"
                    value={ifThreshold}
                    onChange={(e) => setIfThreshold(Number(e.target.value))}
                    className="mt-1.5 w-full accent-sentry-cape-mid"
                  />
                </div>

                <div className="rounded-xl border border-sentry-cape bg-sentry-cape-soft p-3 text-xs text-sentry-void">
                  <strong>Policy Rule:</strong> Escalate if{' '}
                  <code>hybrid_score &gt;= 0.70</code> OR{' '}
                  <code>iforest_score &gt;= {ifThreshold.toFixed(2)}</code>.
                </div>
              </div>
            </div>

            <div className="lg:col-span-2">
              <YellowChartCard
                title="SHAP Feature Contributions"
                subtitle="Top features driving the supervised XGBoost risk score"
              >
                {DEMO_SHAP_FEATURES.length === 0 && !prediction?.shap ? (
                  <EmptyState
                    title="No SHAP explanation computed yet"
                    description="Run inference against the trained Stage 5 XGBoost model to view feature attributions."
                  />
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={prediction?.shap || DEMO_SHAP_FEATURES}
                        layout="vertical"
                        margin={{ left: 30 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#D6ECFA" />
                        <XAxis type="number" stroke="#1E5680" fontSize={11} />
                        <YAxis
                          dataKey="feature"
                          type="category"
                          width={140}
                          stroke="#111115"
                          fontSize={11}
                        />
                        <Tooltip contentStyle={YELLOW_TOOLTIP_STYLE} />
                        <Bar
                          dataKey="impact"
                          name="SHAP Impact"
                          fill="#F3C63B"
                          stroke="#111115"
                          radius={[0, 6, 6, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </YellowChartCard>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

import { BarChart3 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import YellowChartCard from '../components/charts/YellowChartCard';
import PageHeader from '../components/common/PageHeader';
import { EmptyState } from '../components/common/StateViews';
import { YELLOW_TOOLTIP_STYLE } from '../constants/chartStyles';
import { DEMO_MODEL_METRICS } from '../utils/demoData';

export default function ModelPerformancePage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Model Performance"
        subtitle="Per-class Precision, Recall, and F1-score comparison across XGBoost, Isolation Forest, and Hybrid Engine."
        badge="AWAITING BENCHMARK"
      />

      <YellowChartCard
        title="Per-Class Precision, Recall & F1-Score"
        subtitle="Populated from held-out validation/test evaluations in Stages 5–6"
      >
        {DEMO_MODEL_METRICS.length === 0 ? (
          <EmptyState
            title="No model benchmark metrics yet"
            description="Train XGBoost and Isolation Forest in Stage 5 to inspect per-class Precision, Recall, and F1-score."
          />
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DEMO_MODEL_METRICS}>
                <CartesianGrid strokeDasharray="3 3" stroke="#D6ECFA" />
                <XAxis dataKey="attackClass" stroke="#1E5680" fontSize={11} />
                <YAxis domain={[0, 1]} stroke="#1E5680" fontSize={11} />
                <Tooltip contentStyle={YELLOW_TOOLTIP_STYLE} />
                <Legend />
                <Bar dataKey="precision" name="Precision" fill="#6CB4E4" stroke="#1E5680" />
                <Bar dataKey="recall" name="Recall" fill="#111115" stroke="#F3C63B" />
                <Bar dataKey="f1" name="F1-Score" fill="#F3C63B" stroke="#111115" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </YellowChartCard>

      <div className="rounded-2xl border border-sentry-cape/60 bg-white p-4">
        <div className="mb-3 flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-sentry-cape-deep" />
          <h2 className="text-sm font-extrabold text-sentry-void">
            Per-Class Evaluation Breakdown
          </h2>
        </div>

        {DEMO_MODEL_METRICS.length === 0 ? (
          <EmptyState
            title="No evaluation rows available"
            description="Trained model artifacts and metrics will be listed here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-sentry-cape/60 bg-sentry-cape-soft font-mono text-[11px] uppercase text-sentry-cape-deep">
                  <th className="px-3 py-2.5">Traffic / Attack Class</th>
                  <th className="px-3 py-2.5">Precision</th>
                  <th className="px-3 py-2.5">Recall</th>
                  <th className="px-3 py-2.5">F1-Score</th>
                  <th className="px-3 py-2.5">Support</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sentry-cape-soft">
                {DEMO_MODEL_METRICS.map((row) => (
                  <tr key={row.attackClass}>
                    <td className="px-3 py-2.5 font-bold">{row.attackClass}</td>
                    <td className="px-3 py-2.5 font-mono">{row.precision}</td>
                    <td className="px-3 py-2.5 font-mono">{row.recall}</td>
                    <td className="px-3 py-2.5 font-mono">{row.f1}</td>
                    <td className="px-3 py-2.5 font-mono">{row.support}</td>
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

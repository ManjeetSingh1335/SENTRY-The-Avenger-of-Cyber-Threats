import { Gauge } from 'lucide-react';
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
import KpiCard from '../components/common/KpiCard';
import PageHeader from '../components/common/PageHeader';
import { EmptyState } from '../components/common/StateViews';
import { YELLOW_TOOLTIP_STYLE } from '../constants/chartStyles';
import { DEMO_ROBUSTNESS_SERIES } from '../utils/demoData';

export default function RobustnessEvalPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Robustness Evaluation"
        subtitle="Comparative ML & AI robustness metrics: Clean F1, Adversarial F1, ASR, Robustness Gap, Defense Recovery, and Citation Validity."
        badge="AWAITING EVAL"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={Gauge}
          label="Clean F1 / Adv F1"
          value="-- / --"
          hint="Computed in Stage 10 evaluation"
          highlight
        />
        <KpiCard
          icon={Gauge}
          label="Robustness Gap"
          value="--"
          hint="Clean F1 minus Adversarial F1"
          tone="blue"
        />
        <KpiCard
          icon={Gauge}
          label="Defense Recovery"
          value="--"
          hint="FPR & ASR tracked per run"
        />
        <KpiCard
          icon={Gauge}
          label="Citation Validity"
          value="--"
          hint="Evidence support rate tracked per run"
          tone="blue"
        />
      </div>

      <YellowChartCard
        title="Baseline vs. Defended F1 Across Perturbation Budgets"
        subtitle="Real evaluation metrics populate here in Stage 10"
      >
        {DEMO_ROBUSTNESS_SERIES.length === 0 ? (
          <EmptyState
            title="No robustness evaluation runs yet"
            description="Run adversarial ML and prompt-injection evaluations in Stages 9–10 to plot recovery curves."
          />
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DEMO_ROBUSTNESS_SERIES}>
                <CartesianGrid strokeDasharray="3 3" stroke="#D6ECFA" />
                <XAxis dataKey="epsilon" stroke="#1E5680" fontSize={11} />
                <YAxis domain={[0, 1]} stroke="#1E5680" fontSize={11} />
                <Tooltip contentStyle={YELLOW_TOOLTIP_STYLE} />
                <Legend />
                <Bar
                  dataKey="baselineF1"
                  name="Undefended F1"
                  fill="#6CB4E4"
                  stroke="#1E5680"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="defendedF1"
                  name="Defended F1"
                  fill="#F3C63B"
                  stroke="#111115"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </YellowChartCard>
    </div>
  );
}

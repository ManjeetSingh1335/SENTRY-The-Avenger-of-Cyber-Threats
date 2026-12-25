import {
  Activity,
  ArrowRight,
  Bot,
  Cpu,
  Network,
  ShieldAlert,
  Swords,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import YellowChartCard from '../components/charts/YellowChartCard';
import KpiCard from '../components/common/KpiCard';
import PageHeader from '../components/common/PageHeader';
import { EmptyState } from '../components/common/StateViews';
import StatusBadge from '../components/common/StatusBadge';
import { YELLOW_TOOLTIP_STYLE } from '../constants/chartStyles';
import { useSentry } from '../hooks/useSentry';
import { DEMO_TRAFFIC_SERIES } from '../utils/demoData';

export default function CommandCenterPage() {
  const {
    alerts,
    experiments,
    defenseConfig,
    backendStatus,
    systemSummary,
    refreshBackendStatus,
    notify,
  } = useSentry();
  const openAlerts =
    systemSummary?.open_alerts ?? alerts.filter((a) => a.status === 'Open').length;
  const totalAlerts = systemSummary?.total_alerts ?? alerts.length;
  const trackedExperiments =
    systemSummary?.tracked_experiments ?? experiments.length;
  const activeDefenses =
    systemSummary?.active_guardrails ??
    Object.values(defenseConfig).filter((v) => v === true).length;
  const totalDefenses = systemSummary?.total_guardrails ?? 5;
  const datasetsCount = systemSummary?.datasets_count ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Command Center"
        subtitle="Unified SENTRY security posture across hybrid ML detection, incident correlation, AI investigation, and adversarial defenses."
        badge={backendStatus.connected ? 'LIVE' : 'AWAITING DATA'}
        actions={
          <>
            <Link
              to="/ai-investigator"
              className="inline-flex items-center gap-1.5 rounded-xl border border-sentry-void bg-sentry-gold px-3.5 py-2 text-xs font-bold text-sentry-void hover:bg-sentry-gold-light"
            >
              <Bot className="h-4 w-4" />
              Open AI Investigator
            </Link>
            <button
              type="button"
              onClick={async () => {
                const res = await refreshBackendStatus();
                notify(
                  res.connected
                    ? 'Synced status with backend API.'
                    : 'Backend API is offline (start FastAPI on port 8000).'
                );
              }}
              className="rounded-xl border border-sentry-cape bg-white px-3.5 py-2 text-xs font-bold text-sentry-cape-deep hover:bg-sentry-cape-soft"
            >
              Sync Status
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-4 xl:col-span-3">
          <KpiCard
            icon={ShieldAlert}
            label="Open Alerts"
            value={openAlerts}
            hint={`${totalAlerts} total correlated alerts`}
            tone="blue"
          />
          <KpiCard
            icon={Cpu}
            label="Ingested Datasets"
            value={datasetsCount}
            hint="XGBoost + Isolation Forest connect in Stages 5–6"
            tone="blue"
          />
          <KpiCard
            icon={Swords}
            label="Tracked Experiments"
            value={trackedExperiments}
            hint="ML evasion & prompt-injection benchmarks"
            tone="blue"
          />
          <KpiCard
            icon={Network}
            label="Active Guardrails"
            value={`${activeDefenses} / ${totalDefenses}`}
            hint="Human approval enforced for containment"
            tone="blue"
          />
        </div>

        <div className="space-y-5 lg:col-span-8 xl:col-span-9">
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <YellowChartCard
                title="Hybrid Threat & Anomaly Timeline"
                subtitle="Suspicious supervised flows vs. unsupervised Isolation Forest anomalies"
                action={
                  <Link
                    to="/monitoring"
                    className="inline-flex items-center gap-1 text-xs font-bold text-sentry-cape-deep hover:underline"
                  >
                    Live Stream <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                }
              >
                {DEMO_TRAFFIC_SERIES.length === 0 ? (
                  <EmptyState
                    title="No traffic telemetry yet"
                    description="Live network monitoring streams will populate this timeline once the backend pipeline is connected."
                  />
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={DEMO_TRAFFIC_SERIES}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#D6ECFA" />
                        <XAxis dataKey="time" stroke="#1E5680" fontSize={11} />
                        <YAxis stroke="#1E5680" fontSize={11} />
                        <Tooltip contentStyle={YELLOW_TOOLTIP_STYLE} />
                        <Area
                          type="monotone"
                          dataKey="suspicious"
                          name="XGBoost Suspicious"
                          stroke="#C99214"
                          fill="#F3C63B"
                          fillOpacity={0.5}
                          strokeWidth={2}
                        />
                        <Area
                          type="monotone"
                          dataKey="anomalous"
                          name="Isolation Forest Anomaly"
                          stroke="#1E5680"
                          fill="#6CB4E4"
                          fillOpacity={0.45}
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </YellowChartCard>
            </div>

            <div className="rounded-2xl border border-sentry-cape/60 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-sentry-void">
                  Priority Queue
                </h2>
                <Link
                  to="/alerts"
                  className="text-xs font-bold text-sentry-cape-deep hover:underline"
                >
                  View All
                </Link>
              </div>
              {alerts.length === 0 ? (
                <div className="mt-3">
                  <EmptyState
                    title="No alerts in queue"
                    description="Alerts generated by the hybrid ML engine will appear here."
                  />
                </div>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {alerts.slice(0, 4).map((alert) => (
                    <div
                      key={alert.id}
                      className="rounded-xl border border-sentry-gold/60 bg-sentry-aura p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-sentry-void">
                          {alert.id} • {alert.host}
                        </span>
                        <StatusBadge label={alert.severity} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              {
                title: 'Network ML Robustness',
                desc: 'Test constraint-aware feature perturbations and defense recovery.',
                to: '/adversarial-lab',
                icon: Swords,
              },
              {
                title: 'AI Prompt-Injection Lab',
                desc: 'Validate evidence citation integrity under untrusted log attacks.',
                to: '/prompt-injection',
                icon: Bot,
              },
              {
                title: 'Attack Graph Correlation',
                desc: 'Inspect shared-host and temporal relationships across incidents.',
                to: '/attack-graph',
                icon: Activity,
              },
            ].map((card) => (
              <Link
                key={card.to}
                to={card.to}
                className="group flex items-start justify-between gap-3 rounded-2xl border border-sentry-cape/60 bg-white p-4 transition hover:border-sentry-void hover:bg-sentry-aura/70"
              >
                <div>
                  <h3 className="text-sm font-extrabold text-sentry-void">
                    {card.title}
                  </h3>
                  <p className="mt-1 text-xs text-sentry-cape-deep">{card.desc}</p>
                </div>
                <span className="rounded-xl border border-sentry-cape bg-sentry-cape-soft p-2 text-sentry-cape-deep transition group-hover:border-sentry-void group-hover:bg-sentry-gold group-hover:text-sentry-void">
                  <card.icon className="h-4 w-4" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

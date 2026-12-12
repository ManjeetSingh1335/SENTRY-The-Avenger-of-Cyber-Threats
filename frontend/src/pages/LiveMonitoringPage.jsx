import { useState } from 'react';
import { Activity, RefreshCw } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import YellowChartCard from '../components/charts/YellowChartCard';
import PageHeader from '../components/common/PageHeader';
import { EmptyState, LoadingState } from '../components/common/StateViews';
import StatusBadge from '../components/common/StatusBadge';
import { YELLOW_TOOLTIP_STYLE } from '../constants/chartStyles';
import { useSentry } from '../hooks/useSentry';
import { DEMO_FLOW_STREAM, DEMO_TRAFFIC_SERIES } from '../utils/demoData';

export default function LiveMonitoringPage() {
  const { refreshBackendStatus, notify } = useSentry();
  const [flows] = useState(DEMO_FLOW_STREAM);
  const [protocolFilter, setProtocolFilter] = useState('ALL');
  const [loading, setLoading] = useState(false);

  const visibleFlows = flows.filter(
    (f) => protocolFilter === 'ALL' || f.proto === protocolFilter
  );

  const handleRefresh = async () => {
    setLoading(true);
    const res = await refreshBackendStatus();
    setLoading(false);
    notify(
      res.connected
        ? 'Flow stream buffer refreshed from backend.'
        : 'Backend offline — WebSocket flow ingestion connects in Stage 11.'
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Live Network Monitoring"
        subtitle="Real-time network flow telemetry stream (WebSocket ingestion connects in Stage 11)."
        badge="AWAITING STREAM"
        actions={
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sentry-void bg-sentry-gold px-3.5 py-2 text-xs font-bold text-sentry-void hover:bg-sentry-gold-light"
          >
            <RefreshCw className="h-4 w-4" />
            Check Stream Status
          </button>
        }
      />

      <YellowChartCard
        title="Hybrid Risk Score Progression"
        subtitle="Live risk timeline will render once network flows are streamed"
      >
        {DEMO_TRAFFIC_SERIES.length === 0 ? (
          <EmptyState
            title="No flow timeline data yet"
            description="Connect the Stage 11 WebSocket telemetry stream or ingest flow records to populate this chart."
          />
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={DEMO_TRAFFIC_SERIES}>
                <CartesianGrid strokeDasharray="3 3" stroke="#D6ECFA" />
                <XAxis dataKey="time" stroke="#1E5680" fontSize={11} />
                <YAxis stroke="#1E5680" fontSize={11} />
                <Tooltip contentStyle={YELLOW_TOOLTIP_STYLE} />
                <Line
                  type="monotone"
                  dataKey="hybridScore"
                  name="Hybrid Risk Index"
                  stroke="#4A96CC"
                  strokeWidth={3}
                  dot={{ fill: '#F3C63B', stroke: '#111115', r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </YellowChartCard>

      <div className="rounded-2xl border border-sentry-cape/60 bg-white p-4 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-sentry-cape-deep" />
            <h2 className="text-sm font-extrabold text-sentry-void">
              Network Flow Buffer
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {['ALL', 'TCP', 'UDP', 'ICMP'].map((proto) => (
              <button
                key={proto}
                type="button"
                onClick={() => setProtocolFilter(proto)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                  protocolFilter === proto
                    ? 'border-sentry-void bg-sentry-gold text-sentry-void'
                    : 'border-sentry-cape/70 bg-sentry-cape-soft text-sentry-cape-deep hover:bg-sentry-cape/30'
                }`}
              >
                {proto}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <LoadingState message="Checking stream connection..." />
        ) : visibleFlows.length === 0 ? (
          <EmptyState
            title="No network flows captured yet"
            description="Network flows will appear here once backend packet/flow ingestion is active."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-sentry-cape/60 bg-sentry-cape-soft font-mono text-[11px] uppercase text-sentry-cape-deep">
                  <th className="px-3 py-2.5">Flow ID</th>
                  <th className="px-3 py-2.5">Time</th>
                  <th className="px-3 py-2.5">Source</th>
                  <th className="px-3 py-2.5">Destination</th>
                  <th className="px-3 py-2.5">Proto</th>
                  <th className="px-3 py-2.5">XGBoost</th>
                  <th className="px-3 py-2.5">IF Anomaly</th>
                  <th className="px-3 py-2.5">Policy Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sentry-cape-soft">
                {visibleFlows.map((flow) => (
                  <tr key={flow.flowId} className="hover:bg-sentry-aura/60">
                    <td className="px-3 py-2.5 font-mono font-bold text-sentry-void">
                      {flow.flowId}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-sentry-cape-deep">
                      {flow.timestamp}
                    </td>
                    <td className="px-3 py-2.5 font-mono">{flow.src}</td>
                    <td className="px-3 py-2.5 font-mono">{flow.dst}</td>
                    <td className="px-3 py-2.5 font-mono">{flow.proto}</td>
                    <td className="px-3 py-2.5 font-semibold">{flow.xgbLabel}</td>
                    <td className="px-3 py-2.5 font-mono">
                      {flow.iforestAnomaly.toFixed(2)}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge label={flow.decision} />
                    </td>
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

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Play,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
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
import PageHeader from '../components/common/PageHeader';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  SuccessBanner,
} from '../components/common/StateViews';
import StatusBadge from '../components/common/StatusBadge';
import { YELLOW_TOOLTIP_STYLE } from '../constants/chartStyles';
import { useAsyncAction } from '../hooks/useAsyncAction';
import { useSentry } from '../hooks/useSentry';
import { apiClient } from '../services/apiClient';

export default function DatasetExplorerPage() {
  const { authUser, refreshSystemSummary } = useSentry();
  const { loading, error, success, run, clear } = useAsyncAction();
  const [datasets, setDatasets] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [flows, setFlows] = useState([]);
  const [splitFilter, setSplitFilter] = useState('ALL');
  const [cicMaxRows, setCicMaxRows] = useState('250000');

  const loadDatasets = useCallback(async () => {
    if (!authUser) return;
    await run(async () => {
      const response = await apiClient.get('/datasets');
      setDatasets(response.data);
      if (response.data.length > 0) {
        setSelectedId((prev) => prev ?? response.data[0].id);
      }
    }, null);
  }, [authUser, run]);

  useEffect(() => {
    if (!authUser) return undefined;
    let active = true;
    apiClient
      .get('/datasets')
      .then((response) => {
        if (!active) return;
        setDatasets(response.data);
        if (response.data.length > 0) {
          setSelectedId((prev) => prev ?? response.data[0].id);
        }
      })
      .catch(() => {
        if (active) setDatasets([]);
      });
    return () => {
      active = false;
    };
  }, [authUser]);

  const visibleDatasets = useMemo(
    () => (authUser ? datasets : []),
    [authUser, datasets]
  );

  const activeDataset = useMemo(
    () =>
      visibleDatasets.find((d) => d.id === selectedId) ||
      visibleDatasets[0] ||
      null,
    [visibleDatasets, selectedId]
  );

  useEffect(() => {
    if (!authUser || !activeDataset) return undefined;
    let active = true;
    const params =
      splitFilter === 'ALL'
        ? { limit: 15 }
        : { split_partition: splitFilter, limit: 15 };
    apiClient
      .get(`/datasets/${activeDataset.id}/flows`, { params })
      .then((res) => {
        if (active) setFlows(res.data);
      })
      .catch(() => {
        if (active) setFlows([]);
      });
    return () => {
      active = false;
    };
  }, [authUser, activeDataset, splitFilter]);

  const visibleFlows = authUser && activeDataset ? flows : [];

  const handleIngest = (datasetKey) => {
    const parsedMax =
      datasetKey === 'cicids2017' && cicMaxRows.trim()
        ? Number(cicMaxRows)
        : null;
    run(async () => {
      const response = await apiClient.post('/datasets/ingest', {
        dataset_key: datasetKey,
        max_rows: parsedMax,
      });
      const updated = response.data;
      setDatasets((prev) => {
        const without = prev.filter((d) => d.id !== updated.id);
        return [updated, ...without];
      });
      setSelectedId(updated.id);
      await refreshSystemSummary();
    }, `Ingested and preprocessed ${datasetKey.toUpperCase()} without data leakage.`);
  };

  const classChartData = useMemo(() => {
    const dist = activeDataset?.split_config?.class_distribution;
    if (!dist) return [];
    return Object.entries(dist)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);
  }, [activeDataset]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dataset Explorer"
        subtitle="CIC-IDS2017 & UNSW-NB15 provenance tracking, leakage-free stratified splits, and train-only scaler fitting."
        badge={
          visibleDatasets.length > 0
            ? `${visibleDatasets.length} READY`
            : 'AWAITING DATA'
        }
        actions={
          <>
            <button
              type="button"
              disabled={!authUser || loading}
              onClick={() => handleIngest('unsw_nb15')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sentry-void bg-sentry-gold px-3.5 py-2 text-xs font-bold text-sentry-void hover:bg-sentry-gold-light disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              Ingest UNSW-NB15
            </button>
            <button
              type="button"
              disabled={!authUser || loading}
              onClick={() => handleIngest('cicids2017')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sentry-cape bg-sentry-cape-soft px-3.5 py-2 text-xs font-bold text-sentry-cape-deep hover:bg-sentry-cape/30 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              Ingest CIC-IDS2017
            </button>
            <button
              type="button"
              disabled={!authUser || loading}
              onClick={loadDatasets}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sentry-cape/70 bg-white px-3 py-2 text-xs font-bold text-sentry-cape-deep hover:bg-sentry-cape-soft disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          </>
        }
      />

      {!authUser && (
        <div className="rounded-2xl border border-sentry-void bg-sentry-cream p-4 text-xs text-sentry-void">
          <strong>Sign in required:</strong> Click <strong>Sign In</strong> in
          the top-right bar (e.g. <code>admin@sentry.local</code>) to view
          registered datasets or trigger ingestion.
        </div>
      )}

      {authUser && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sentry-cape/60 bg-white px-4 py-3 text-xs">
          <span className="font-bold text-sentry-void">
            CIC-IDS2017 Stratified Row Cap (leave blank for full 2.83M rows):
          </span>
          <input
            type="number"
            min="1000"
            max="3000000"
            step="50000"
            value={cicMaxRows}
            onChange={(e) => setCicMaxRows(e.target.value)}
            placeholder="Full dataset"
            className="w-40 rounded-xl border border-sentry-cape/60 bg-sentry-cape-soft/50 px-3 py-1.5 font-mono text-xs font-bold text-sentry-void focus:border-sentry-gold focus:bg-white focus:outline-none"
          />
        </div>
      )}

      {error && <ErrorState message={error} onRetry={loadDatasets} />}
      <SuccessBanner message={success} onDismiss={clear} />

      {loading ? (
        <LoadingState message="Running dataset ingestion, deduplication, and train-only scaler fitting..." />
      ) : visibleDatasets.length === 0 ? (
        <EmptyState
          title="No datasets registered in PostgreSQL yet"
          description="Sign in as admin or researcher and click Ingest UNSW-NB15 / Ingest CIC-IDS2017 (or run scripts/ingest_datasets.py)."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {visibleDatasets.map((ds) => {
              const isSelected = ds.id === activeDataset?.id;
              const splits = ds.split_config?.splits || {};
              return (
                <button
                  key={ds.id}
                  type="button"
                  onClick={() => setSelectedId(ds.id)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    isSelected
                      ? 'border-sentry-void bg-sentry-cream shadow-xs'
                      : 'border-sentry-cape/60 bg-white hover:bg-sentry-cape-soft/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-mono text-xs font-bold text-sentry-void">
                      <Database className="h-4 w-4 text-sentry-cape-deep" />
                      {ds.source_type}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge
                        label={`${ds.feature_count} Raw Features`}
                        variant="Blue"
                      />
                      <StatusBadge
                        label={
                          ds.leakage_verified
                            ? 'Leakage Verified'
                            : 'Unverified'
                        }
                        variant={ds.leakage_verified ? 'Solid' : 'Outline'}
                      />
                    </div>
                  </div>
                  <h3 className="mt-2 text-base font-black text-sentry-void">
                    {ds.name}
                  </h3>
                  <p className="mt-1 font-mono text-xs text-sentry-cape-deep">
                    {ds.record_count.toLocaleString()} clean records • Train{' '}
                    {(splits.train || 0).toLocaleString()} / Val{' '}
                    {(splits.val || 0).toLocaleString()} / Test{' '}
                    {(splits.test || 0).toLocaleString()}
                  </p>
                </button>
              );
            })}
          </div>

          {activeDataset && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              <div className="rounded-2xl border border-sentry-cape/60 bg-white p-4 text-xs space-y-3">
                <div className="flex items-center gap-2 border-b border-sentry-cape-soft pb-2.5">
                  <ShieldCheck className="h-4 w-4 text-sentry-cape-deep" />
                  <h2 className="text-sm font-extrabold text-sentry-void">
                    Provenance &amp; Leakage Audit
                  </h2>
                </div>
                <p>
                  <strong>SHA-256 Digest:</strong>{' '}
                  <code className="break-all rounded bg-sentry-cape-soft px-1.5 py-0.5 font-mono text-[11px] text-sentry-cape-deep">
                    {activeDataset.provenance_hash}
                  </code>
                </p>
                <p>
                  <strong>Duplicates Removed Pre-Split:</strong>{' '}
                  <span className="font-mono font-bold">
                    {(
                      activeDataset.split_config?.deduplication
                        ?.duplicates_removed ?? 0
                    ).toLocaleString()}
                  </span>
                </p>
                <p>
                  <strong>Cross-Split Overlap Removed:</strong>{' '}
                  <span className="font-mono font-bold">
                    {(
                      activeDataset.split_config?.deduplication
                        ?.cross_split_overlap_removed ?? 0
                    ).toLocaleString()}
                  </span>
                </p>
                <p>
                  <strong>Transformed Features:</strong>{' '}
                  <span className="font-mono font-bold">
                    {activeDataset.split_config?.transformed_feature_count ??
                      activeDataset.feature_count}
                  </span>
                </p>
                <p className="inline-flex items-center gap-1.5 font-bold text-sentry-cape-deep">
                  <CheckCircle2 className="h-4 w-4" />
                  Scaler fitted strictly on training partition
                </p>
              </div>

              <div className="lg:col-span-2">
                <YellowChartCard
                  title={`Class Distribution — ${activeDataset.name}`}
                  subtitle="Clean deduplicated flow counts across attack categories"
                >
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={classChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#D6ECFA" />
                        <XAxis
                          dataKey="name"
                          stroke="#1E5680"
                          fontSize={10}
                          interval={0}
                          angle={-15}
                          textAnchor="end"
                          height={55}
                        />
                        <YAxis stroke="#1E5680" fontSize={11} />
                        <Tooltip contentStyle={YELLOW_TOOLTIP_STYLE} />
                        <Bar
                          dataKey="count"
                          name="Flows"
                          fill="#F3C63B"
                          stroke="#111115"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </YellowChartCard>
              </div>
            </div>
          )}

          {activeDataset && (
            <div className="rounded-2xl border border-sentry-cape/60 bg-white p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-sentry-void">
                  Persisted Normalized Flow Sample ({activeDataset.name})
                </h2>
                <div className="flex items-center gap-1.5">
                  {['ALL', 'train', 'val', 'test'].map((part) => (
                    <button
                      key={part}
                      type="button"
                      onClick={() => setSplitFilter(part)}
                      className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-bold ${
                        splitFilter === part
                          ? 'border-sentry-void bg-sentry-gold text-sentry-void'
                          : 'border-sentry-cape/70 bg-sentry-cape-soft text-sentry-cape-deep hover:bg-sentry-cape/30'
                      }`}
                    >
                      {part}
                    </button>
                  ))}
                </div>
              </div>

              {visibleFlows.length === 0 ? (
                <EmptyState
                  title="No sample flows in this partition"
                  description="Re-ingest dataset or select ALL partitions."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-sentry-cape/60 bg-sentry-cape-soft font-mono text-[11px] uppercase text-sentry-cape-deep">
                        <th className="px-3 py-2">ID</th>
                        <th className="px-3 py-2">Split</th>
                        <th className="px-3 py-2">Src IP</th>
                        <th className="px-3 py-2">Dst IP : Port</th>
                        <th className="px-3 py-2">Proto</th>
                        <th className="px-3 py-2">Label</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sentry-cape-soft">
                      {visibleFlows.map((flow) => (
                        <tr key={flow.id} className="hover:bg-sentry-aura/60">
                          <td className="px-3 py-2 font-mono font-bold">
                            {flow.id}
                          </td>
                          <td className="px-3 py-2">
                            <StatusBadge
                              label={flow.split_partition || '-'}
                              variant={
                                flow.split_partition === 'test'
                                  ? 'Solid'
                                  : 'Blue'
                              }
                            />
                          </td>
                          <td className="px-3 py-2 font-mono">{flow.src_ip}</td>
                          <td className="px-3 py-2 font-mono">
                            {flow.dst_ip}:{flow.dst_port}
                          </td>
                          <td className="px-3 py-2 font-mono">{flow.protocol}</td>
                          <td className="px-3 py-2 font-bold text-sentry-void">
                            {flow.ground_truth_label}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

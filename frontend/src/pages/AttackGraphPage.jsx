import { useState } from 'react';
import { Network, RotateCcw } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import { EmptyState } from '../components/common/StateViews';
import StatusBadge from '../components/common/StatusBadge';
import AttackGraphCanvas from '../components/graph/AttackGraphCanvas';
import { DEMO_GRAPH_EDGES, DEMO_GRAPH_NODES } from '../utils/demoData';

export default function AttackGraphPage() {
  const [selectedNode, setSelectedNode] = useState(null);
  const [filterType, setFilterType] = useState('ALL');

  const visibleNodes =
    filterType === 'ALL'
      ? DEMO_GRAPH_NODES
      : DEMO_GRAPH_NODES.filter((n) => n.data.nodeType === filterType);

  const visibleIds = new Set(visibleNodes.map((n) => n.id));
  const visibleEdges = DEMO_GRAPH_EDGES.filter(
    (e) => visibleIds.has(e.source) && visibleIds.has(e.target)
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Attack Graph"
        subtitle="Correlated Hosts, IPs, Alerts, Incidents, and External Destinations (NetworkX engine connects in Stage 7)."
        badge="AWAITING GRAPH"
        actions={
          <button
            type="button"
            onClick={() => {
              setFilterType('ALL');
              setSelectedNode(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sentry-void bg-sentry-gold px-3.5 py-2 text-xs font-bold text-sentry-void hover:bg-sentry-gold-light"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Graph View
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {['ALL', 'Incident', 'Alert', 'Host', 'External Destination'].map(
          (type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilterType(type)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                filterType === type
                  ? 'border-sentry-void bg-sentry-gold text-sentry-void'
                  : 'border-sentry-cape/70 bg-white text-sentry-cape-deep hover:bg-sentry-cape-soft'
              }`}
            >
              {type}
            </button>
          )
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {visibleNodes.length === 0 ? (
            <EmptyState
              title="No incident graph generated yet"
              description="Once alerts are correlated in Stage 7, NetworkX relationships will render interactively here."
            />
          ) : (
            <AttackGraphCanvas
              rawNodes={visibleNodes}
              rawEdges={visibleEdges}
              selectedNodeId={selectedNode?.id}
              onSelectNode={(node) => setSelectedNode(node)}
            />
          )}
        </div>

        <div className="rounded-2xl border border-sentry-cape/60 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 border-b border-sentry-cape-soft pb-3">
            <Network className="h-4 w-4 text-sentry-cape-deep" />
            <h2 className="text-sm font-extrabold text-sentry-void">
              Node &amp; Evidence Inspector
            </h2>
          </div>

          {selectedNode ? (
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <p className="font-mono text-[11px] uppercase text-sentry-cape-deep">
                  Entity Type
                </p>
                <div className="mt-1">
                  <StatusBadge label={selectedNode.data.nodeType} variant="Solid" />
                </div>
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase text-sentry-cape-deep">
                  Label
                </p>
                <p className="mt-1 whitespace-pre-line font-bold text-sentry-void">
                  {selectedNode.data.label}
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-xs text-sentry-cape-deep">
              No node selected. Graph nodes and backing evidence IDs will appear
              here once incident correlation runs.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

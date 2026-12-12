import { useEffect, useMemo } from 'react';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  useEdgesState,
  useNodesState,
} from '@xyflow/react';

function styleNode(node, selectedId) {
  const isSelected = node.id === selectedId;
  const nodeType = node.data?.nodeType;

  let background = '#FFFFFF';
  let border = '2px solid #6CB4E4';
  let color = '#111115';

  if (nodeType === 'Incident') {
    background = '#F3C63B';
    border = '2.5px solid #111115';
    color = '#111115';
  } else if (nodeType === 'Alert') {
    background = '#FFF7C2';
    border = '2px solid #C99214';
    color = '#111115';
  } else if (nodeType === 'Host') {
    background = '#EAF5FC';
    border = '2px solid #4A96CC';
    color = '#1E5680';
  } else if (nodeType === 'External Destination') {
    background = '#111115';
    border = '2.5px solid #F3C63B';
    color = '#FFFFFF';
  }

  return {
    ...node,
    style: {
      background,
      color,
      border: isSelected ? '3px solid #111115' : border,
      borderRadius: '14px',
      padding: '10px 14px',
      fontSize: '12px',
      fontWeight: 700,
      whiteSpace: 'pre-line',
      textAlign: 'center',
      width: 190,
      boxShadow: isSelected
        ? '0 0 0 4px rgba(243, 198, 59, 0.45)'
        : '0 6px 14px rgba(17, 17, 21, 0.12)',
    },
  };
}

export default function AttackGraphCanvas({
  rawNodes,
  rawEdges,
  selectedNodeId,
  onSelectNode,
  heightClass = 'h-[470px]',
}) {
  const styledInitialNodes = useMemo(
    () => rawNodes.map((n) => styleNode(n, selectedNodeId)),
    [rawNodes, selectedNodeId]
  );

  const styledInitialEdges = useMemo(
    () =>
      rawEdges.map((edge) => ({
        ...edge,
        style: { stroke: '#4A96CC', strokeWidth: 2.2 },
        labelStyle: { fill: '#111115', fontSize: 11, fontWeight: 700 },
        labelBgStyle: { fill: '#FFFBE6', fillOpacity: 0.95 },
      })),
    [rawEdges]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(styledInitialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(styledInitialEdges);

  useEffect(() => {
    setNodes(styledInitialNodes);
  }, [styledInitialNodes, setNodes]);

  useEffect(() => {
    setEdges(styledInitialEdges);
  }, [styledInitialEdges, setEdges]);

  return (
    <div
      className={`${heightClass} w-full overflow-hidden rounded-2xl border border-sentry-cape bg-sentry-aura/50`}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={(_, node) => onSelectNode?.(node)}
        fitView
      >
        <Background color="#6CB4E4" gap={20} size={1.2} />
        <Controls />
        <MiniMap
          nodeColor={(n) =>
            n.data?.nodeType === 'Incident'
              ? '#F3C63B'
              : n.data?.nodeType === 'Host'
                ? '#6CB4E4'
                : n.data?.nodeType === 'External Destination'
                  ? '#111115'
                  : '#FFF7C2'
          }
          maskColor="rgba(234, 245, 252, 0.72)"
        />
      </ReactFlow>
    </div>
  );
}

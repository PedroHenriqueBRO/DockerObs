import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Server, Network, RefreshCw, ChevronDown, ChevronRight, Cpu, Activity } from 'lucide-react';
import { apiGet } from '../services/api';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { AUTO_REFRESH_INTERVAL } from '../utils/constants';
import { truncate } from '../utils/formatters';
import { showError } from '../components/Shared/ToastContainer';
import type {
  SwarmTopologyResponse,
  TopologyNode,
  TopologyService,
  TopologyTask,
  TopologyNetwork,
} from '../types/docker';
import './SwarmTopologiaPage.css';

/* ── Helpers ────────────────────────────────────────────────────────── */

function strToColor(s: string): string {
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = s.charCodeAt(i) + ((hash << 5) - hash);
  }
  const colors = [
    '#22d3ee', '#a855f7', '#fb923c', '#4ade80', '#facc15',
    '#f87171', '#38bdf8', '#e879f9', '#34d399', '#fbbf24',
  ];
  return colors[Math.abs(hash) % colors.length];
}

function formatManagerStatus(ms: unknown): string {
  if (!ms) return 'Worker';
  if (typeof ms === 'string') return ms;
  if (typeof ms === 'object') {
    const obj = ms as { Leader?: boolean; Reachability?: string };
    if (obj.Leader) return 'Leader';
    if (obj.Reachability) return obj.Reachability;
    return 'Manager';
  }
  return String(ms);
}

function getNodeIconType(ms: unknown): string {
  const label = formatManagerStatus(ms).toLowerCase();
  if (label === 'leader') return 'leader';
  if (label === 'reachable' || label === 'manager') return 'manager';
  return 'worker';
}

function getNodeBadgeType(ms: unknown): string {
  const label = formatManagerStatus(ms).toLowerCase();
  if (label === 'leader') return 'leader';
  if (label === 'reachable' || label === 'manager') return 'reachable';
  return 'worker-badge';
}

function replicaStateClass(state: string): string {
  const s = state.toLowerCase();
  if (s.startsWith('running')) return 'running';
  if (s.startsWith('pending') || s.startsWith('preparing') || s.startsWith('starting')) return 'pending';
  if (s.startsWith('failed') || s.startsWith('rejected')) return 'failed';
  return 'shutdown';
}

/* ── SVG Overlay Diagram (Conceitual) ──────────── */

interface ServiceNode {
  name: string;
  color: string;
}

interface ServicesByNetwork {
  [networkName: string]: ServiceNode[];
}

function OverlayDiagram({ servicesByNetwork, allNetworks }: {
  servicesByNetwork: ServicesByNetwork;
  allNetworks: string[];
}) {
  const hasData = Object.keys(servicesByNetwork).length > 0;
  const W = 800, H = 380;

  // Layout uniforme: 3 nós de 220px, 2 gaps de 50px
  const nw = 220, gap = 50;
  const starts = [20, 20 + 220 + 50, 20 + 2*(220 + 50)]; // [20, 290, 560]
  const centers = starts.map(s => s + nw / 2);           // [130, 400, 670]
  const ends = starts.map(s => s + nw);                   // [240, 510, 780]

  // Overlay labels nos gaps
  const gap1Center = (ends[0] + starts[1]) / 2; // (240+290)/2 = 265
  const gap2Center = (ends[1] + starts[2]) / 2; // (510+560)/2 = 535

  return (
    <div className="overlay-diagram-container">
      <div className="overlay-diagram-svg-container">
        <svg viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg" style={{ background: 'transparent' }}>
          {/* Título */}
          <text x={W / 2} y="26" textAnchor="middle" fill="#c084fc" fontSize="14" fontWeight="600" fontFamily="Inter, sans-serif">
            Routing Mesh — Conectividade Overlay
          </text>
          <text x={W / 2} y="42" textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="Inter, sans-serif">
            O Routing Mesh do Swarm roteia requisições para qualquer réplica em qualquer nó, independente de rede overlay
          </text>

          {/* Routing Mesh - borda externa */}
          <rect x="10" y="58" width={W - 20} height={H - 78} rx="12" fill="none" stroke="rgba(168,85,247,0.15)" strokeWidth="1.5" strokeDasharray="8,4" />
          <text x={W - 14} y="68" textAnchor="end" fill="#a855f7" fontSize="9" fontFamily="Inter, sans-serif" fontStyle="italic">Routing Mesh (Ingress)</text>

          {/* ── Nó 1 ── */}
          <rect x={starts[0]} y="70" width={nw} height={250} rx="8" fill="rgba(23,23,30,0.6)" stroke="rgba(147,51,234,0.15)" strokeWidth="1" />
          <text x={centers[0]} y="94" textAnchor="middle" fill="#f1f5f9" fontSize="12" fontWeight="600" fontFamily="Inter, sans-serif">Nó 1 (Manager)</text>
          <rect x={starts[0] + 12} y="106" width={nw - 24} height="34" rx="6" fill="rgba(34,211,238,0.1)" stroke="rgba(34,211,238,0.2)" strokeWidth="1" />
          <text x={centers[0]} y="127" textAnchor="middle" fill="#22d3ee" fontSize="11" fontFamily="JetBrains Mono, monospace">web:1</text>
          <rect x={starts[0] + 12} y="148" width={nw - 24} height="34" rx="6" fill="rgba(168,85,247,0.1)" stroke="rgba(168,85,247,0.2)" strokeWidth="1" />
          <text x={centers[0]} y="169" textAnchor="middle" fill="#a855f7" fontSize="11" fontFamily="JetBrains Mono, monospace">api:1</text>
          <rect x={starts[0] + 12} y="190" width={nw - 24} height="34" rx="6" fill="rgba(251,146,60,0.1)" stroke="rgba(251,146,60,0.2)" strokeWidth="1" />
          <text x={centers[0]} y="211" textAnchor="middle" fill="#fb923c" fontSize="11" fontFamily="JetBrains Mono, monospace">db:1</text>

          {/* ── Nó 2 ── */}
          <rect x={starts[1]} y="70" width={nw} height="250" rx="8" fill="rgba(23,23,30,0.6)" stroke="rgba(147,51,234,0.15)" strokeWidth="1" />
          <text x={centers[1]} y="94" textAnchor="middle" fill="#f1f5f9" fontSize="12" fontWeight="600" fontFamily="Inter, sans-serif">Nó 2 (Worker)</text>
          <rect x={starts[1] + 12} y="106" width={nw - 24} height="34" rx="6" fill="rgba(34,211,238,0.1)" stroke="rgba(34,211,238,0.2)" strokeWidth="1" />
          <text x={centers[1]} y="127" textAnchor="middle" fill="#22d3ee" fontSize="11" fontFamily="JetBrains Mono, monospace">web:2</text>
          <rect x={starts[1] + 12} y="148" width={nw - 24} height="34" rx="6" fill="rgba(168,85,247,0.1)" stroke="rgba(168,85,247,0.2)" strokeWidth="1" />
          <text x={centers[1]} y="169" textAnchor="middle" fill="#a855f7" fontSize="11" fontFamily="JetBrains Mono, monospace">api:2</text>

          {/* ── Nó 3 ── */}
          <rect x={starts[2]} y="70" width={nw} height="250" rx="8" fill="rgba(23,23,30,0.6)" stroke="rgba(147,51,234,0.15)" strokeWidth="1" />
          <text x={centers[2]} y="94" textAnchor="middle" fill="#f1f5f9" fontSize="12" fontWeight="600" fontFamily="Inter, sans-serif">Nó 3 (Worker)</text>
          <rect x={starts[2] + 12} y="148" width={nw - 24} height="34" rx="6" fill="rgba(251,146,60,0.1)" stroke="rgba(251,146,60,0.2)" strokeWidth="1" />
          <text x={centers[2]} y="169" textAnchor="middle" fill="#fb923c" fontSize="11" fontFamily="JetBrains Mono, monospace">db:2</text>

          {/* ── Overlay Network A (web+api) ── */}
          {/* Linha horizontal no gap entre Nó 1 e Nó 2 */}
          <line x1={centers[0]} y1="286" x2={centers[1]} y2="286" stroke="#22d3ee" strokeWidth="1.5" strokeDasharray="6,3" opacity="0.6" />
          <rect x={gap1Center - 65} y="276" width="130" height="20" rx="10" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.25)" strokeWidth="1" />
          <text x={gap1Center} y="290" textAnchor="middle" fill="#22d3ee" fontSize="9" fontWeight="600" fontFamily="Inter, sans-serif">Overlay A (web+api)</text>

          {/* ── Overlay Network B (api+db) ── */}
          {/* Linha horizontal no gap entre Nó 2 e Nó 3 */}
          <line x1={centers[0]} y1="305" x2={centers[2]} y2="305" stroke="#fb923c" strokeWidth="1.5" strokeDasharray="6,3" opacity="0.6" />
          <rect x={gap2Center - 75} y="295" width="150" height="20" rx="10" fill="rgba(251,146,60,0.12)" stroke="rgba(251,146,60,0.25)" strokeWidth="1" />
          <text x={gap2Center} y="309" textAnchor="middle" fill="#fb923c" fontSize="9" fontWeight="600" fontFamily="Inter, sans-serif">Overlay B (api+db)</text>

          {/* Legenda no rodapé */}
          <text x={W / 2} y={H - 10} textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="Inter, sans-serif">
            ← Routing Mesh: qualquer porta publicada em qualquer nó → serviço correto, independente de qual nó tem a réplica
          </text>
        </svg>
      </div>
      <p className="overlay-diagram-caption">
        O diagrama acima é conceitual. Abaixo está a topologia real do seu cluster com os dados atuais.
      </p>
    </div>
  );
}

/* ── RealTopologyDiagram ─────────────────────── */

function RealTopologyDiagram({ nodes, services, tasks, networks }: {
  nodes: TopologyNode[];
  services: TopologyService[];
  tasks: TopologyTask[];
  networks: TopologyNetwork[];
}) {
  // Mapa: service → node → tasks[] (só running)
  const tasksBySvN: Record<string, Record<string, TopologyTask[]>> = {};
  for (const t of tasks) {
    if (t.DesiredState?.toLowerCase() !== 'running') continue;
    const sn = t.ServiceName || '';
    const nd = t.Node || '';
    if (!tasksBySvN[sn]) tasksBySvN[sn] = {};
    if (!tasksBySvN[sn][nd]) tasksBySvN[sn][nd] = [];
    tasksBySvN[sn][nd].push(t);
  }

  // Mapa: node → services[]
  const svcByNode: Record<string, TopologyService[]> = {};
  for (const svc of services) {
    const sname = svc.Name || '';
    const sTasks = tasksBySvN[sname] || {};
    const nodeNames = Object.keys(sTasks);
    if (nodeNames.length === 0) {
      if (!svcByNode['__unassigned__']) svcByNode['__unassigned__'] = [];
      svcByNode['__unassigned__'].push(svc);
    } else {
      for (const nn of nodeNames) {
        if (!svcByNode[nn]) svcByNode[nn] = [];
        svcByNode[nn].push(svc);
      }
    }
  }

  // Mapa: overlay network → Set<nodes>
  const netToNodes: Record<string, Set<string>> = {};
  for (const net of networks) {
    const netName = net.Name || '';
    const connected = new Set<string>();
    for (const svc of services) {
      if ((svc.Networks || []).includes(netName)) {
        const sname = svc.Name || '';
        const sTasks = tasksBySvN[sname] || {};
        for (const nn of Object.keys(sTasks)) connected.add(nn);
      }
    }
    netToNodes[netName] = connected;
  }

  // Só redes overlay com conexão
  const activeOverlays = Object.entries(netToNodes).filter(([, nodes]) => nodes.size > 0);

  if (nodes.length === 0) return null;

  // Layout dinâmico (mesmo estilo do diagrama conceitual)
  const SVG_W = 800;
  const NODE_W = Math.min(200, Math.max(160, (SVG_W - 40 - (nodes.length - 1) * 30) / nodes.length));
  const GAP = 30;
  const TOTAL_W = nodes.length * NODE_W + (nodes.length - 1) * GAP;
  const OFFSET = Math.max(10, (SVG_W - TOTAL_W) / 2);
  const CARD_H = 30;       // altura de cada card de serviço (igual ao demo)
  const CARD_GAP = 8;      // gap entre cards
  const HEADER_H = 42;     // altura do header do nó
  const MAX_SVC_VISIBLE = 4;
  const maxSvcCount = Math.min(MAX_SVC_VISIBLE, Math.max(...nodes.map(nd => (svcByNode[nd.Hostname || ''] || []).length), 1));
  const cardsHeight = maxSvcCount * (CARD_H + CARD_GAP) - CARD_GAP;
  const overlayArea = activeOverlays.some(([, nds]) => nds.size >= 2) ? 40 : 0;
  const NODE_H = HEADER_H + 16 + cardsHeight + 20 + overlayArea;
  const SVG_H = 56 + NODE_H + 10;

  // Y base do overlay (logo abaixo dos cards de serviço, dentro do nó)
  const overlayY = 56 + HEADER_H + 16 + cardsHeight + 12;

  // Helper: cores consistentes por network name
  function netColor(name: string): string {
    const idx = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
    return ['#22d3ee', '#fb923c', '#a78bfa', '#4ade80', '#f472b6', '#facc15'][idx % 6];
  }

  return (
    <div className="overlay-diagram-container">
      <div className="overlay-diagram-svg-container" style={{ overflowX: TOTAL_W > SVG_W - 20 ? 'auto' : 'hidden' }}>
        <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} xmlns="http://www.w3.org/2000/svg" style={{ background: 'transparent', minWidth: SVG_W }}>
          {/* Título */}
          <text x={SVG_W / 2} y="20" textAnchor="middle" fill="#c084fc" fontSize="13" fontWeight="600" fontFamily="Inter, sans-serif">
            Topologia Real do Cluster — Nós, Serviços e Redes Overlay
          </text>
          <text x={SVG_W / 2} y="36" textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="Inter, sans-serif">
            Distribuição de réplicas por nó e conexões de rede overlay entre eles
          </text>

          {/* Routing Mesh border */}
          <rect x="5" y="46" width={SVG_W - 10} height={SVG_H - 56} rx="10" fill="none" stroke="rgba(168,85,247,0.12)" strokeWidth="1" strokeDasharray="6,3" />
          <text x={SVG_W - 10} y="54" textAnchor="end" fill="#a855f7" fontSize="8" fontFamily="Inter, sans-serif" fontStyle="italic">Routing Mesh</text>

          {/* ── Nodes ── */}
          {nodes.map((node, idx) => {
            const hostname = node.Hostname || '-';
            const x = OFFSET + idx * (NODE_W + GAP);
            const center = x + NODE_W / 2;
            const msLabel = formatManagerStatus(node.ManagerStatus);
            const iconType = getNodeIconType(node.ManagerStatus);
            const svcsHere = svcByNode[hostname] || [];
            const visibleSvcs = svcsHere.slice(0, MAX_SVC_VISIBLE);
            const extra = svcsHere.length - MAX_SVC_VISIBLE;

            return (
              <g key={node.ID || hostname}>
                {/* Node box */}
                <rect x={x} y="56" width={NODE_W} height={NODE_H} rx="8" fill="rgba(23,23,30,0.6)" stroke="rgba(147,51,234,0.15)" strokeWidth="1" />
                {/* Header background */}
                <rect x={x} y="56" width={NODE_W} height={HEADER_H} rx="8" fill="rgba(0,0,0,0.25)" />
                <rect x={x} y={56 + HEADER_H - 10} width={NODE_W} height="10" fill="rgba(0,0,0,0.25)" />

                {/* Node icon + name */}
                <text x={x + 10} y={56 + HEADER_H / 2 + 5} fontSize="14" fill={
                  iconType === 'leader' ? '#facc15' : iconType === 'manager' ? '#a855f7' : '#22d3ee'
                } fontFamily="sans-serif" textAnchor="middle">
                  {iconType === 'leader' ? '★' : iconType === 'manager' ? '⬡' : '●'}
                </text>
                <text x={x + 28} y={56 + HEADER_H / 2 + 5} fill="#e2e8f0" fontSize="12" fontWeight="600" fontFamily="Inter, sans-serif">
                  {hostname}
                </text>
                {/* Badge */}
                <rect x={x + NODE_W - 8 - (msLabel.length * 8 + 14)} y={56 + HEADER_H / 2 - 8} rx="8" width={msLabel.length * 8 + 14} height="16"
                  fill={iconType === 'leader' ? 'rgba(250,204,21,0.15)' : iconType === 'manager' ? 'rgba(168,85,247,0.15)' : 'rgba(34,211,238,0.12)'}
                  stroke={iconType === 'leader' ? 'rgba(250,204,21,0.2)' : iconType === 'manager' ? 'rgba(168,85,247,0.2)' : 'rgba(34,211,238,0.15)'}
                  strokeWidth="0.5" />
                <text x={x + NODE_W - 8 - ((msLabel.length * 8 + 14) / 2)} y={56 + HEADER_H / 2 + 4} textAnchor="middle"
                  fill={iconType === 'leader' ? '#facc15' : iconType === 'manager' ? '#a855f7' : '#22d3ee'}
                  fontSize="9" fontWeight="600" fontFamily="Inter, sans-serif">{msLabel}</text>

                {/* Cards de serviço (estilo = diagrama conceitual) */}
                {svcsHere.length === 0 && (
                  <text x={center} y={56 + HEADER_H + 30} textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="Inter, sans-serif">
                    Nenhum serviço
                  </text>
                )}
                {visibleSvcs.map((svc, si) => {
                  const sname = svc.Name || '-';
                  const color = strToColor(sname);
                  const cnt = (tasksBySvN[sname] || {})[hostname]?.length || 0;
                  const sy = 56 + HEADER_H + 12 + si * (CARD_H + CARD_GAP);
                  return (
                    <g key={sname}>
                      {/* Card retangular (igual ao demo) */}
                      <rect x={x + 10} y={sy} width={NODE_W - 20} height={CARD_H} rx="6"
                        fill={`${color}18`} stroke={`${color}30`} strokeWidth="1" />
                      {/* Nome do serviço:réplicas em monospace */}
                      <text x={x + NODE_W / 2} y={sy + CARD_H / 2 + 4} textAnchor="middle" fill={color}
                        fontSize="10" fontWeight="500" fontFamily="JetBrains Mono, monospace">
                        {sname}:{cnt}
                      </text>
                    </g>
                  );
                })}
                {extra > 0 && (
                  <text x={center} y={56 + HEADER_H + 12 + MAX_SVC_VISIBLE * (CARD_H + CARD_GAP) - CARD_GAP + 14} textAnchor="middle" fill="#64748b" fontSize="8" fontFamily="Inter, sans-serif">
                    +{extra} serviços
                  </text>
                )}
              </g>
            );
          })}

          {/* ── Overlay lines entre nós (igual ao demo) ── */}
          {activeOverlays.map(([netName, connNodes]) => {
            const nArr = [...connNodes].filter(n => nodes.some(nd => nd.Hostname === n));
            if (nArr.length < 2) return null;
            const color = netColor(netName);
            const getCX = (nn: string) => {
              const idx = nodes.findIndex(nd => nd.Hostname === nn);
              return OFFSET + idx * (NODE_W + GAP) + NODE_W / 2;
            };
            const xMin = Math.min(...nArr.map(getCX));
            const xMax = Math.max(...nArr.map(getCX));
            // Calcula labelWidth baseado no nome
            const labelWidth = Math.max(60, netName.length * 7.5 + 30);
            return (
              <g key={netName}>
                <line x1={xMin} y1={overlayY} x2={xMax} y2={overlayY} stroke={color} strokeWidth="1.5" strokeDasharray="6,3" opacity="0.6" />
                <rect x={(xMin + xMax) / 2 - labelWidth / 2} y={overlayY - 10} width={labelWidth} height="20" rx="10"
                  fill="rgba(0,0,0,0.5)" stroke={color} strokeWidth="0.5" strokeOpacity="0.3" />
                <text x={(xMin + xMax) / 2} y={overlayY + 4} textAnchor="middle" fill={color} fontSize="8" fontWeight="600" fontFamily="Inter, sans-serif">
                  {netName}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="overlay-diagram-caption">
        Diagrama vivo da topologia Swarm — atualizado a cada {AUTO_REFRESH_INTERVAL / 1000}s.
        Réplicas por serviço em cada nó; linhas tracejadas representam redes overlay compartilhadas.
      </p>
    </div>
  );
}

/* ── NetworkMap ─────────────────────────────────────────────────────── */

function NetworkCardList({ services }: { services: TopologyService[] }) {
  // Agrupar serviços por rede overlay
  const servicesByNetwork: ServicesByNetwork = {};
  for (const svc of services) {
    const nets = svc.Networks || [];
    for (const net of nets) {
      if (!servicesByNetwork[net]) servicesByNetwork[net] = [];
      servicesByNetwork[net].push({ name: svc.Name || '-', color: strToColor(svc.Name || '-') });
    }
  }

  const networkNames = Object.keys(servicesByNetwork);

  if (networkNames.length === 0) {
    return (
      <div className="topologia-empty">
        <Network size={40} className="topologia-empty-icon" />
        <p className="topologia-empty-text">Nenhuma rede overlay detectada</p>
      </div>
    );
  }

  return (
    <div className="network-card-list">
      {networkNames.map((netName) => (
        <div key={netName} className="network-card">
          <div className="network-card-header">
            <Network size={16} className="network-icon" style={{ color: '#fb923c' }} />
            <span className="network-name">{netName}</span>
          </div>
          <div className="network-services">
            {servicesByNetwork[netName].map((svc) => (
              <span key={svc.name} className="network-service-tag">{svc.name}</span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Main Page ──────────────────────────────────────────────────────── */

const SwarmTopologiaPage: React.FC = () => {
  const [data, setData] = useState<SwarmTopologyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedServices, setExpandedServices] = useState<Set<string>>(new Set());

  const fetchTopology = useCallback(async () => {
    const res = await apiGet('/api/docker/swarm-topology');
    const d = res as unknown as SwarmTopologyResponse;
    if (d.ok) {
      setData(d);
    } else {
      showError('Erro ao carregar topologia');
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchTopology(); }, [fetchTopology]);
  useAutoRefresh(fetchTopology, AUTO_REFRESH_INTERVAL, true);

  // Tasks agrupadas por service name e node (só running)
  const tasksByServiceNode = useMemo(() => {
    const map: Record<string, Record<string, TopologyTask[]>> = {};
    if (!data) return map;
    const runningTasks = data.tasks.filter(t => t.DesiredState?.toLowerCase() === 'running');
    for (const t of runningTasks) {
      const sn = t.ServiceName || '';
      const node = t.Node || '';
      if (!map[sn]) map[sn] = {};
      if (!map[sn][node]) map[sn][node] = [];
      map[sn][node].push(t);
    }
    return map;
  }, [data]);

  // Serviços agrupados por nó
  const servicesByNode = useMemo(() => {
    const map: Record<string, TopologyService[]> = {};
    if (!data) return map;
    for (const svc of data.services) {
      const sname = svc.Name || '';
      const tasks = tasksByServiceNode[sname] || {};
      const nodesWithIt = Object.keys(tasks);
      if (nodesWithIt.length === 0) {
        // Service without tasks — show under "unassigned"
        if (!map['__unassigned__']) map['__unassigned__'] = [];
        map['__unassigned__'].push(svc);
      } else {
        for (const node of nodesWithIt) {
          if (!map[node]) map[node] = [];
          map[node].push(svc);
        }
      }
    }
    return map;
  }, [data, tasksByServiceNode]);

  const toggleExpand = (serviceName: string) => {
    setExpandedServices((prev) => {
      const next = new Set(prev);
      if (next.has(serviceName)) next.delete(serviceName);
      else next.add(serviceName);
      return next;
    });
  };

  // Resumo
  const nodeCount = data?.nodes?.length || 0;
  const svcCount = data?.services?.length || 0;
  const taskCount = data?.tasks?.filter(t => t.DesiredState?.toLowerCase() === 'running')?.length || 0;
  const netCount = data?.networks?.length || 0;

  if (loading) {
    return (
      <div className="page animate-fade-in">
        <h2 className="page-title gradient-text">Topologia Swarm</h2>
        <div className="topologia-loading">
          <RefreshCw size={18} className="spin" />
          <span>Carregando topologia do cluster...</span>
        </div>
      </div>
    );
  }

  if (!data || !data.ok || nodeCount === 0) {
    return (
      <div className="page animate-fade-in">
        <h2 className="page-title gradient-text">Topologia Swarm</h2>
        <div className="topologia-empty">
          <Server size={48} className="topologia-empty-icon" />
          <p className="topologia-empty-title">Nenhum cluster Swarm detectado</p>
          <p className="topologia-empty-text">
            Inicialize um Swarm na página de Observabilidade Swarm para visualizar a topologia.
          </p>
        </div>
      </div>
    );
  }

  // Mapa de redes para o diagrama
  const servicesByNetwork: ServicesByNetwork = {};
  for (const svc of data.services) {
    const nets = svc.Networks || [];
    for (const net of nets) {
      if (!servicesByNetwork[net]) servicesByNetwork[net] = [];
      servicesByNetwork[net].push({ name: svc.Name || '-', color: strToColor(svc.Name || '-') });
    }
  }

  return (
    <div className="page animate-fade-in">
      <h2 className="page-title gradient-text">Topologia Swarm</h2>

      <div className="topologia-container">
        {/* Info bar */}
        <div className="topologia-info-bar">
          <div className="topologia-info-item">
            <Server size={14} />
            <span>Nós: <span className="info-value">{nodeCount}</span></span>
          </div>
          <div className="topologia-info-item">
            <Activity size={14} />
            <span>Serviços: <span className="info-value">{svcCount}</span></span>
          </div>
          <div className="topologia-info-item">
            <Cpu size={14} />
            <span>Réplicas: <span className="info-value">{taskCount}</span></span>
          </div>
          <div className="topologia-info-item">
            <Network size={14} />
            <span>Redes Overlay: <span className="info-value">{netCount}</span></span>
          </div>
        </div>

        {/* Legend */}
        <div className="topologia-legend">
          <span className="legend-item">
            <span className="legend-dot" style={{ background: '#a855f7' }} />
            Manager
          </span>
          <span className="legend-item">
            <span className="legend-dot" style={{ background: '#facc15' }} />
            Leader
          </span>
          <span className="legend-item">
            <span className="legend-dot" style={{ background: '#22d3ee' }} />
            Worker
          </span>
          <span className="legend-item">
            <span className="legend-dot" style={{ background: '#4ade80' }} />
            Running
          </span>
          <span className="legend-item">
            <span className="legend-dot" style={{ background: '#facc15' }} />
            Pending/Starting
          </span>
          <span className="legend-item">
            <span className="legend-dot" style={{ background: '#f87171' }} />
            Failed
          </span>
          <span className="legend-item">
            <span className="legend-dot" style={{ border: '1px dashed rgba(251,146,60,0.4)' }} />
            Overlay Network
          </span>
        </div>

        {/* Diagrama de Overlay / Routing Mesh */}
        <div className="overlay-section">
          <div className="overlay-header">
            <Network size={20} style={{ color: '#fb923c' }} />
            <div>
              <h3>Redes Overlay &amp; Routing Mesh</h3>
              <span className="overlay-subtitle">
                Redes overlay conectam serviços entre nós; o routing mesh encaminha requisições para qualquer réplica
              </span>
            </div>
          </div>

          <OverlayDiagram
            servicesByNetwork={servicesByNetwork}
            allNetworks={data.networks.map((n) => n.Name || '')}
          />

          {/* Diagrama da topologia real */}
          <div className="real-topology-section">
            <RealTopologyDiagram
              nodes={data.nodes}
              services={data.services}
              tasks={data.tasks}
              networks={data.networks}
            />
          </div>
        </div>

        {/* Redes Overlay Reais */}
        <div>
          <h3 className="topologia-section-title">Redes Overlay do Cluster</h3>
          <NetworkCardList services={data.services} />
        </div>

        {/* Nodes */}
        <div>
          <h3 className="topologia-section-title">
            Nós do Cluster ({nodeCount})
          </h3>
          <div className="cluster-grid">
            {data.nodes.map((node) => {
              const hostname = node.Hostname || '-';
              const nodeId = truncate(node.ID || '-', 10);
              const iconType = getNodeIconType(node.ManagerStatus);
              const badgeType = getNodeBadgeType(node.ManagerStatus);
              const msLabel = formatManagerStatus(node.ManagerStatus);
              const servicesHere = servicesByNode[hostname] || [];

              return (
                <div key={node.ID || hostname} className="node-card">
                  <div className="node-header">
                    <div className="node-header-left">
                      <div className={`node-icon ${iconType}`}>
                        {iconType === 'leader' ? '★' : iconType === 'manager' ? '⬡' : '●'}
                      </div>
                      <div>
                        <div className="node-name">{hostname}</div>
                        <div className="node-status-text">{nodeId} · {node.Status || '-'}</div>
                      </div>
                    </div>
                    <div>
                      <span className={`node-badge ${badgeType}`}>{msLabel}</span>
                    </div>
                  </div>
                  <div className="node-services">
                    {servicesHere.length === 0 ? (
                      <div style={{ fontSize: 11, color: '#64748b', textAlign: 'center', padding: '12px 0' }}>
                        Nenhum serviço neste nó
                      </div>
                    ) : (
                      servicesHere.map((svc) => {
                        const sname = svc.Name || '-';
                        const isExpanded = expandedServices.has(sname);
                        const color = strToColor(sname);
                        const tasksHere = (tasksByServiceNode[sname] || {})[hostname] || [];

                        return (
                          <div key={sname} className="node-service">
                            <div className="service-header" onClick={() => toggleExpand(sname)}>
                              <div className="service-info">
                                <span className="service-color-dot" style={{ background: color }} />
                                <span>
                                  <span className="service-name-text">{sname}</span>
                                  <span className="service-image-text">{svc.Image ? truncate(svc.Image, 24) : ''}</span>
                                </span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span className="service-replicas-count">
                                  {tasksHere.length}
                                </span>
                                {isExpanded ? (
                                  <ChevronDown size={14} className="shrink-0" style={{ color: '#64748b' }} />
                                ) : (
                                  <ChevronRight size={14} className="shrink-0" style={{ color: '#64748b' }} />
                                )}
                              </div>
                            </div>

                            {isExpanded && tasksHere.length > 0 && (
                              <div className="service-replicas">
                                {tasksHere.map((task) => {
                                  const tid = task.ID || '';
                                  const state = task.CurrentState || task.DesiredState || '-';
                                  return (
                                    <div key={tid} className="replica-item">
                                      <span className="replica-id">{truncate(tid, 16)}</span>
                                      <span className={`replica-state ${replicaStateClass(state)}`}>
                                        <span className="legend-dot" style={{
                                          width: 6, height: 6,
                                          background: replicaStateClass(state) === 'running' ? '#4ade80'
                                            : replicaStateClass(state) === 'pending' ? '#facc15'
                                            : replicaStateClass(state) === 'failed' ? '#f87171'
                                            : '#64748b'
                                        }} />
                                        {state}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SwarmTopologiaPage;

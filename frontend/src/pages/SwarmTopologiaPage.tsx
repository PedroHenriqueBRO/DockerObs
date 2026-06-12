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

/* ── SVG Overlay Diagram ────────────────────────────────────────────── */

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

  return (
    <div className="overlay-diagram-container">
      <div className="overlay-diagram-svg-container">
        <svg viewBox="0 0 800 380" xmlns="http://www.w3.org/2000/svg" style={{ background: 'transparent' }}>
          {/* Fundo */}
          <rect x="0" y="0" width="800" height="380" fill="none" />

          {/* Título */}
          <text x="400" y="28" textAnchor="middle" fill="#c084fc" fontSize="14" fontWeight="600" fontFamily="Inter, sans-serif">
            Routing Mesh — Conectividade Overlay
          </text>
          <text x="400" y="46" textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="Inter, sans-serif">
            O Routing Mesh do Swarm roteia requisições para qualquer réplica em qualquer nó, independente de rede overlay
          </text>

          {/* Nó 1 */}
          <rect x="30" y="70" width="230" height="270" rx="8" fill="rgba(23,23,30,0.6)" stroke="rgba(147,51,234,0.15)" strokeWidth="1" />
          <text x="145" y="96" textAnchor="middle" fill="#f1f5f9" fontSize="12" fontWeight="600" fontFamily="Inter, sans-serif">Nó 1 (Manager)</text>
          <rect x="46" y="108" width="198" height="36" rx="6" fill="rgba(34,211,238,0.1)" stroke="rgba(34,211,238,0.2)" strokeWidth="1" />
          <text x="145" y="131" textAnchor="middle" fill="#22d3ee" fontSize="11" fontFamily="JetBrains Mono, monospace">web:1</text>
          <rect x="46" y="152" width="198" height="36" rx="6" fill="rgba(168,85,247,0.1)" stroke="rgba(168,85,247,0.2)" strokeWidth="1" />
          <text x="145" y="175" textAnchor="middle" fill="#a855f7" fontSize="11" fontFamily="JetBrains Mono, monospace">api:1</text>
          <rect x="46" y="196" width="198" height="36" rx="6" fill="rgba(251,146,60,0.1)" stroke="rgba(251,146,60,0.2)" strokeWidth="1" />
          <text x="145" y="219" textAnchor="middle" fill="#fb923c" fontSize="11" fontFamily="JetBrains Mono, monospace">db:1</text>

          {/* Nó 2 */}
          <rect x="300" y="70" width="230" height="270" rx="8" fill="rgba(23,23,30,0.6)" stroke="rgba(147,51,234,0.15)" strokeWidth="1" />
          <text x="415" y="96" textAnchor="middle" fill="#f1f5f9" fontSize="12" fontWeight="600" fontFamily="Inter, sans-serif">Nó 2 (Worker)</text>
          <rect x="316" y="108" width="198" height="36" rx="6" fill="rgba(34,211,238,0.1)" stroke="rgba(34,211,238,0.2)" strokeWidth="1" />
          <text x="415" y="131" textAnchor="middle" fill="#22d3ee" fontSize="11" fontFamily="JetBrains Mono, monospace">web:2</text>
          <rect x="316" y="152" width="198" height="36" rx="6" fill="rgba(168,85,247,0.1)" stroke="rgba(168,85,247,0.2)" strokeWidth="1" />
          <text x="415" y="175" textAnchor="middle" fill="#a855f7" fontSize="11" fontFamily="JetBrains Mono, monospace">api:2</text>

          {/* Nó 3 */}
          <rect x="570" y="70" width="200" height="270" rx="8" fill="rgba(23,23,30,0.6)" stroke="rgba(147,51,234,0.15)" strokeWidth="1" />
          <text x="670" y="96" textAnchor="middle" fill="#f1f5f9" fontSize="12" fontWeight="600" fontFamily="Inter, sans-serif">Nó 3 (Worker)</text>
          <rect x="586" y="152" width="168" height="36" rx="6" fill="rgba(251,146,60,0.1)" stroke="rgba(251,146,60,0.2)" strokeWidth="1" />
          <text x="670" y="175" textAnchor="middle" fill="#fb923c" fontSize="11" fontFamily="JetBrains Mono, monospace">db:2</text>

          {/* Overlay Network A (web+api) */}
          <line x1="145" y1="126" x2="415" y2="126" stroke="#22d3ee" strokeWidth="1.5" strokeDasharray="6,3" opacity="0.6" />
          <rect x="230" y="115" width="120" height="22" rx="11" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.25)" strokeWidth="1" />
          <text x="290" y="130" textAnchor="middle" fill="#22d3ee" fontSize="9" fontWeight="600" fontFamily="Inter, sans-serif">Overlay A (web+api)</text>

          {/* Overlay Network B (api+db) */}
          <line x1="145" y1="214" x2="670" y2="214" stroke="#fb923c" strokeWidth="1.5" strokeDasharray="6,3" opacity="0.6" />
          <rect x="310" y="278" width="140" height="22" rx="11" fill="rgba(251,146,60,0.12)" stroke="rgba(251,146,60,0.25)" strokeWidth="1" />
          <text x="380" y="293" textAnchor="middle" fill="#fb923c" fontSize="9" fontWeight="600" fontFamily="Inter, sans-serif">Overlay B (api+db)</text>

          {/* Routing Mesh - linha externa representando o mesh */}
          <rect x="15" y="55" width="770" height="300" rx="12" fill="none" stroke="rgba(168,85,247,0.15)" strokeWidth="1.5" strokeDasharray="8,4" />
          <text x="780" y="62" textAnchor="end" fill="#a855f7" fontSize="9" fontFamily="Inter, sans-serif" fontStyle="italic">Routing Mesh (Ingress)</text>

          {/* Legend */}
          <text x="400" y="350" textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="Inter, sans-serif">
            ← Routing Mesh: qualquer porta publicada em qualquer nó → serviço correto, independente de qual nó tem a réplica
          </text>
        </svg>
      </div>
      <p className="overlay-diagram-caption">
        O diagrama acima é conceitual. Abaixo estão os dados reais do seu cluster Swarm.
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

  // Tasks agrupadas por service name e node
  const tasksByServiceNode = useMemo(() => {
    const map: Record<string, Record<string, TopologyTask[]>> = {};
    if (!data) return map;
    for (const t of data.tasks) {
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
  const taskCount = data?.tasks?.length || 0;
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

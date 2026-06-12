import React, { useState, useCallback, useEffect } from 'react';
import { RefreshCw, Search, Radio, CheckCircle, XCircle, LogOut } from 'lucide-react';
import FileBrowser from '../components/DockerFile/FileBrowser';
import FileEditor from '../components/DockerFile/FileEditor';
import DockerTable from '../components/Observabilidade/DockerTable';
import DockerCard from '../components/Observabilidade/DockerCard';
import { apiGet, apiPost } from '../services/api';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { AUTO_REFRESH_INTERVAL } from '../utils/constants';
import { truncate } from '../utils/formatters';
import { showError, showSuccess } from '../components/Shared/ToastContainer';
import { useModal } from '../hooks/useModal';
import InspectModal from '../components/Shared/InspectModal';
import ServiceActionModal from '../components/Shared/ServiceActionModal';
import ConfirmModal from '../components/Shared/ConfirmModal';
import type { SwarmService, SwarmTask, SwarmNode } from '../types/docker';
import './SwarmPage.css';

function formatManagerStatus(ms: unknown): string {
  if (!ms) return '-';
  if (typeof ms === 'string') return ms;
  if (typeof ms === 'object') {
    const obj = ms as { Leader?: boolean; Reachability?: string };
    if (obj.Leader) return 'Leader';
    if (obj.Reachability) return obj.Reachability;
    return 'Manager';
  }
  return String(ms);
}

const SwarmPage: React.FC = () => {
  const [pwd, setPwd] = useState('');
  const [currentFile, setCurrentFile] = useState<{ path: string; name: string } | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [services, setServices] = useState<SwarmService[]>([]);
  const [tasks, setTasks] = useState<SwarmTask[]>([]);
  const [stackName, setStackName] = useState('');
  const [stackServices, setStackServices] = useState<SwarmService[] | null>(null);
  const [initResult, setInitResult] = useState<'success' | 'error' | ''>('');
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveLoading, setLeaveLoading] = useState(false);
  const [loadingServices, setLoadingServices] = useState(false);
  const [nodes, setNodes] = useState<SwarmNode[]>([]);
  const [loadingNodes, setLoadingNodes] = useState(false);
  const [selectedService, setSelectedService] = useState<string | null>(null);
  const tokenModal = useModal();

  const fetchServices = useCallback(async () => {
    setLoadingServices(true);
    const data = await apiGet('/api/docker/services');
    if (data.ok && data.output) {
      const lines = data.output.split('\n').filter(Boolean);
      const svcs = lines.map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
      setServices(svcs);
    } else {
      setServices([]);
    }
    setLoadingServices(false);
  }, []);

  const fetchNodes = useCallback(async () => {
    setLoadingNodes(true);
    const data = await apiGet('/api/docker/swarm-nodes');
    if (data.ok && data.output) {
      const lines = data.output.split('\n').filter(Boolean);
      const nds = lines.map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
      setNodes(nds);
    } else {
      setNodes([]);
    }
    setLoadingNodes(false);
  }, []);

  const handleFetchToken = useCallback(async (role: 'worker' | 'manager') => {
    const data = await apiGet(`/api/docker/swarm-token?role=${role}`);
    if (data.ok && data.output) {
      tokenModal.open(`Docker Swarm Join Token — ${role.charAt(0).toUpperCase() + role.slice(1)}`, data.output);
    } else {
      showError(data.error || `Erro ao obter token ${role}`);
    }
  }, []);

  const handleNodePromote = useCallback(async (hostname: string) => {
    const data = await apiPost('/api/docker/swarm-node-promote-demote', { action: 'promote', hostname });
    if (data.ok) {
      showSuccess(`Node "${hostname}" promovido a manager`);
      fetchNodes();
    } else {
      showError(data.error || `Erro ao promover node ${hostname}`);
    }
  }, [fetchNodes]);

  const handleNodeDemote = useCallback(async (hostname: string) => {
    const data = await apiPost('/api/docker/swarm-node-promote-demote', { action: 'demote', hostname });
    if (data.ok) {
      showSuccess(`Node "${hostname}" demovido a worker`);
      fetchNodes();
    } else {
      showError(data.error || `Erro ao demover node ${hostname}`);
    }
  }, [fetchNodes]);

  const fetchServicePs = useCallback(async () => {
    if (services.length === 0) { setTasks([]); return; }
    const allTasks: SwarmTask[] = [];
    for (const svc of services) {
      const name = svc.Name || '';
      if (!name) continue;
      const data = await apiGet(`/api/docker/service-ps?service=${encodeURIComponent(name)}`);
      if (data.ok && data.output) {
        const lines = data.output.split('\n').filter(Boolean);
        for (const l of lines) {
          try {
            const task = JSON.parse(l);
            task.ServiceName = name;
            allTasks.push(task);
          } catch { /* skip */ }
        }
      }
    }
    setTasks(allTasks);
  }, [services]);

  const handleServiceScale = useCallback(async (service: string, replicas: string) => {
    const data = await apiPost('/api/docker/service-scale', { service, replicas });
    if (data.ok) {
      showSuccess(`Service "${service}" escalado para ${replicas} réplicas`);
      fetchServices();
      fetchServicePs();
    } else {
      showError(data.error || `Erro ao escalar service ${service}`);
    }
  }, [fetchServices, fetchServicePs]);

  const handleServiceUpdateImage = useCallback(async (service: string, image: string) => {
    const data = await apiPost('/api/docker/service-update-image', { service, image });
    if (data.ok) {
      showSuccess(`Imagem do service "${service}" atualizada para ${image}`);
      fetchServices().catch(() => {});
      fetchServicePs().catch(() => {});
    } else {
      showError(data.error || `Erro ao atualizar imagem do service ${service}`);
    }
  }, [fetchServices, fetchServicePs]);

  const handleServiceRemove = useCallback(async (service: string) => {
    if (!confirm(`Remover service "${service}"?`)) return;
    const data = await apiPost('/api/docker/service-remove', { service });
    if (data.ok) {
      showSuccess(`Service "${service}" removido`);
      fetchServices();
      fetchServicePs();
    } else {
      showError(data.error || `Erro ao remover service ${service}`);
    }
  }, [fetchServices, fetchServicePs]);

  useEffect(() => { fetchServices(); }, [fetchServices]);
  useEffect(() => { fetchServicePs(); }, [fetchServicePs]);
  useEffect(() => { fetchNodes(); }, [fetchNodes]);

  // Auto-refresh services a cada 10s
  useAutoRefresh(fetchServices, AUTO_REFRESH_INTERVAL, true);
  useAutoRefresh(fetchNodes, AUTO_REFRESH_INTERVAL, true);

  const handleSwarmInit = async () => {
    const data = await apiPost('/api/docker/swarm-init', {});
    if (data.ok) {
      setInitResult('success');
      showSuccess('Swarm inicializado');
    } else {
      setInitResult('error');
      showError(data.error || 'Erro desconhecido');
    }
    setTimeout(() => setInitResult(''), 4000);
    fetchServices();
  };

  const handleLeaveSwarm = async () => {
    setLeaveLoading(true);
    const data = await apiPost('/api/docker/swarm-leave', {});
    setLeaveModalOpen(false);
    setLeaveLoading(false);
    if (data.ok) {
      setInitResult('success');
      showSuccess('Swarm abandonado');
    } else {
      setInitResult('error');
      showError(data.error || 'Erro ao abandonar swarm');
    }
    setTimeout(() => setInitResult(''), 4000);
    fetchServices();
  };

  const handleStackServices = async () => {
    if (!stackName.trim()) { showError('Digite o nome do stack'); return; }
    const data = await apiGet(`/api/docker/stack-services?name=${encodeURIComponent(stackName)}`);
    if (data.ok && data.output) {
      const lines = data.output.split('\n').filter(Boolean);
      const svcs = lines.map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
      setStackServices(svcs);
    } else {
      setStackServices([]);
    }
  };

  const handleFileSelect = useCallback((path: string, name: string) => {
    setCurrentFile({ path, name });
  }, []);

  return (
    <div className="page animate-fade-in">
      <h2 className="page-title gradient-text">DockerSwarm</h2>
      <div className="swarm-page-layout">
        {/* Swarm Observability */}
        <div className="swarm-observability">
          <h3 className="swarm-section-title">Observabilidade Swarm</h3>
          <div className="swarm-actions">
            <button className="btn-primary" onClick={handleSwarmInit}>
              <Radio size={14} />
              <span>Swarm Init</span>
            </button>
            <button className="btn-danger-outline" onClick={() => setLeaveModalOpen(true)}>
              <LogOut size={14} />
              <span>Leave Swarm</span>
            </button>
            <button className="btn-secondary" onClick={fetchServices} disabled={loadingServices}>
              <RefreshCw size={14} className={loadingServices ? 'spin' : ''} />
              <span>{loadingServices ? 'Buscando...' : 'Service LS'}</span>
            </button>
            <button className="btn-secondary" onClick={() => handleFetchToken('worker')}>
              <span>Worker Token</span>
            </button>
            <button className="btn-secondary" onClick={() => handleFetchToken('manager')}>
              <span>Manager Token</span>
            </button>
          </div>
          {initResult && (
            <div className={`swarm-init-toast swarm-init-toast--${initResult}`}>
              {initResult === 'success' ? <CheckCircle size={16} /> : <XCircle size={16} />}
              <span>{initResult === 'success' ? 'Swarm Initialized' : 'Erro ao inicializar Swarm'}</span>
            </div>
          )}

          <h4 className="swarm-subtitle">docker node ls</h4>
          <DockerCard title="docker node ls">
            <DockerTable
              headers={['ID', 'HOSTNAME', 'STATUS', 'AVAILABILITY', 'MANAGER STATUS']}
              rows={nodes.map((n) => [
                truncate(n.ID || '-', 14),
                n.Hostname || '-',
                n.Status || '-',
                n.Availability || '-',
                formatManagerStatus(n.ManagerStatus),
              ])}
              actions={[
                (_row: React.ReactNode[], idx: number) => {
                  const node = nodes[idx];
                  if (!node) return null;
                  const hostname = node.Hostname || '';
                  if (!hostname) return null;
                  const ms = node.ManagerStatus;
                  const msLabel = formatManagerStatus(ms).toLowerCase();
                  if (msLabel === 'leader') return null;
                  const isReachable = msLabel === 'reachable';

                  if (isReachable) {
                    return (
                      <button
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-all duration-150 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20"
                        onClick={() => handleNodeDemote(hostname)}
                        title="Demover de manager para worker"
                      >
                        <span>Demote</span>
                      </button>
                    );
                  }
                  return (
                    <button
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-all duration-150 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                      onClick={() => handleNodePromote(hostname)}
                      title="Promover de worker para manager"
                    >
                      <span>Promote</span>
                    </button>
                  );
                },
              ]}
            />
          </DockerCard>

          <h4 className="swarm-subtitle">docker service ls</h4>
          <DockerCard title="docker service ls">
            <DockerTable
              headers={['ID', 'NAME', 'MODE', 'REPLICAS', 'IMAGE', 'PORTS']}
              rows={services.map((s) => [
                truncate(s.ID || '-', 14),
                <button
                  key={s.Name}
                  className="service-name-link"
                  onClick={() => setSelectedService(s.Name || '')}
                >
                  {s.Name || '-'}
                </button>,
                s.Mode || '-',
                s.Replicas || '-',
                s.Image || '-',
                s.Ports || '-',
              ])}
              actions={[
                (_row: React.ReactNode[], idx: number) => {
                  const svc = services[idx];
                  if (!svc) return null;
                  const name = svc.Name || '';
                  if (!name) return null;
                  return (
                    <button
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-all duration-150 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                      onClick={() => handleServiceRemove(name)}
                      title="Remover service"
                    >
                      <span>Remove</span>
                    </button>
                  );
                },
              ]}
            />
          </DockerCard>

          <h4 className="swarm-subtitle">docker service ps</h4>
          <DockerCard title="docker service ps">
            <DockerTable
              headers={['SERVIÇO', 'TASK ID', 'IMAGE', 'DESIRED', 'CURRENT', 'NODE']}
              rows={tasks.map((t) => [
                t.ServiceName || '-',
                truncate(t.ID || '-', 14),
                truncate(t.Image || '-', 20),
                t.DesiredState || '-',
                t.CurrentState || '-',
                t.Node || '-',
              ])}
            />
          </DockerCard>

          <h4 className="swarm-subtitle">docker stack services</h4>
          <div className="stack-search-row">
            <input
              type="text"
              value={stackName}
              onChange={(e) => setStackName(e.target.value)}
              placeholder="Nome do stack"
              className="action-input"
              onKeyDown={(e) => e.key === 'Enter' && handleStackServices()}
            />
            <button className="btn-secondary" onClick={handleStackServices}>
              <Search size={14} />
              <span>Buscar</span>
            </button>
          </div>
          <DockerCard title="Stack Services">
            {stackServices === null ? (
              <div className="muted" style={{ padding: 16, textAlign: 'center' }}>Informe o nome e clique em Buscar</div>
            ) : stackServices.length === 0 ? (
              <div className="muted" style={{ padding: 16, textAlign: 'center' }}>Nenhum serviço encontrado</div>
            ) : (
              <DockerTable
                headers={['ID', 'NAME', 'MODE', 'REPLICAS', 'IMAGE', 'PORTS']}
                rows={stackServices.map((s) => [
                  truncate(s.ID || '-', 14),
                  s.Name || '-',
                  s.Mode || '-',
                  s.Replicas || '-',
                  s.Image || '-',
                  s.Ports || '-',
                ])}
              />
            )}
          </DockerCard>
        </div>

        {/* Swarm File Manager */}
        <div className="swarm-file-section">
          <h4 className="swarm-subtitle">Swarm Files</h4>
          <div className="file-manager-layout" style={{ flex: 1 }}>
            <FileBrowser
              section="swarm"
              pwd={pwd}
              onPwdChange={(p) => { setPwd(p); setRefreshKey((k) => k + 1); }}
              onFileSelect={handleFileSelect}
              refreshKey={refreshKey}
            />
            {currentFile ? (
              <FileEditor
                section="swarm"
                filePath={currentFile.path}
                fileName={currentFile.name}
                onClose={() => setCurrentFile(null)}
              />
            ) : (
              <div className="no-file-selected">
                <div className="no-file-content">
                  <span className="no-file-icon">⬡</span>
                  <p>Selecione um arquivo Swarm para editar</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <ServiceActionModal
        isOpen={selectedService !== null}
        serviceName={selectedService || ''}
        onClose={() => setSelectedService(null)}
        onScale={handleServiceScale}
        onUpdateImage={handleServiceUpdateImage}
      />

      <InspectModal
        isOpen={tokenModal.isOpen}
        title={tokenModal.title}
        jsonContent={tokenModal.jsonContent}
        onClose={tokenModal.close}
      />

      <ConfirmModal
        isOpen={leaveModalOpen}
        title="Leave Swarm"
        message="Tem certeza que deseja forçar a saída deste swarm? Esta ação pode causar perda de contexto dos services e interrupção dos serviços em execução. O nó atual será removido do swarm imediatamente."
        confirmLabel="Sim, sair do swarm"
        cancelLabel="Cancelar"
        danger
        loading={leaveLoading}
        onConfirm={handleLeaveSwarm}
        onCancel={() => setLeaveModalOpen(false)}
      />
    </div>
  );
};

export default SwarmPage;

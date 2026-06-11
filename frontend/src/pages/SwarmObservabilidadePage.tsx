import React, { useState, useCallback, useEffect } from 'react';
import { RefreshCw, Radio, CheckCircle, XCircle, LogOut, Trash2, ArrowLeft, Eye } from 'lucide-react';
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
import type { SwarmService, SwarmTask, SwarmNode, SwarmStack } from '../types/docker';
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

const SwarmObservabilidadePage: React.FC = () => {
  const [services, setServices] = useState<SwarmService[]>([]);
  const [tasks, setTasks] = useState<SwarmTask[]>([]);
  const [stacks, setStacks] = useState<SwarmStack[]>([]);
  const [selectedStack, setSelectedStack] = useState<string | null>(null);
  const [stackServices, setStackServices] = useState<SwarmService[] | null>(null);
  const [initResult, setInitResult] = useState<'success' | 'error' | ''>('');
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveLoading, setLeaveLoading] = useState(false);
  const [loadingServices, setLoadingServices] = useState(false);
  const [nodes, setNodes] = useState<SwarmNode[]>([]);
  const [loadingNodes, setLoadingNodes] = useState(false);
  const [selectedService, setSelectedService] = useState<string | null>(null);
  const [selectedServiceImage, setSelectedServiceImage] = useState<string>('');
  const [removeServiceTarget, setRemoveServiceTarget] = useState<string | null>(null);
  const [removeServiceLoading, setRemoveServiceLoading] = useState(false);
  const [removeStackTarget, setRemoveStackTarget] = useState<string | null>(null);
  const [removeStackLoading, setRemoveStackLoading] = useState(false);
  const tokenModal = useModal();
  const taskInspectModal = useModal();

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

  const fetchStacks = useCallback(async () => {
    const data = await apiGet('/api/docker/stack-ls');
    if (data.ok && data.output) {
      const lines = data.output.split('\n').filter(Boolean);
      const sts = lines.map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
      setStacks(sts);
    } else {
      setStacks([]);
    }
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
      fetchServices();
      fetchServicePs();
    } else {
      showError(data.error || `Erro ao atualizar imagem do service ${service}`);
    }
  }, [fetchServices, fetchServicePs]);

  const handleServiceRemoveConfirm = useCallback(async () => {
    if (!removeServiceTarget) return;
    setRemoveServiceLoading(true);
    const service = removeServiceTarget;
    setRemoveServiceTarget(null);
    const data = await apiPost('/api/docker/service-remove', { service });
    setRemoveServiceLoading(false);
    if (data.ok) {
      showSuccess(`Service "${service}" removido`);
      fetchServices();
      fetchServicePs();
    } else {
      showError(data.error || `Erro ao remover service ${service}`);
    }
  }, [fetchServices, fetchServicePs, removeServiceTarget]);

  useEffect(() => { fetchServices(); }, [fetchServices]);
  useEffect(() => { fetchServicePs(); }, [fetchServicePs]);
  useEffect(() => { fetchNodes(); }, [fetchNodes]);
  useEffect(() => { fetchStacks(); }, [fetchStacks]);

  // Auto-refresh
  useAutoRefresh(fetchServices, AUTO_REFRESH_INTERVAL, true);
  useAutoRefresh(fetchNodes, AUTO_REFRESH_INTERVAL, true);
  useAutoRefresh(fetchStacks, AUTO_REFRESH_INTERVAL, true);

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

  const handleStackClick = async (name: string) => {
    setSelectedStack(name);
    const data = await apiGet(`/api/docker/stack-services?name=${encodeURIComponent(name)}`);
    if (data.ok && data.output) {
      const lines = data.output.split('\n').filter(Boolean);
      const svcs = lines.map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
      setStackServices(svcs);
    } else {
      setStackServices([]);
    }
  };

  const handleStackBack = () => {
    setSelectedStack(null);
    setStackServices(null);
  };

  const handleStackRemoveConfirm = async () => {
    if (!removeStackTarget) return;
    setRemoveStackLoading(true);
    const name = removeStackTarget;
    setRemoveStackTarget(null);
    const data = await apiPost('/api/docker/stack-rm', { name });
    setRemoveStackLoading(false);
    if (data.ok) {
      showSuccess(`Stack "${name}" removido`);
      if (selectedStack === name) handleStackBack();
      fetchStacks();
    } else {
      showError(data.error || `Erro ao remover stack ${name}`);
    }
  };

  const handleTaskInspect = useCallback(async (taskId: string, serviceName: string) => {
    const data = await apiPost('/api/docker/inspect', { type: 'task', name: taskId });
    if (data.ok && data.parsed) {
      taskInspectModal.open(`Inspect: task — ${serviceName} / ${truncate(taskId, 14)}`, data.parsed);
    } else if (data.ok && data.output) {
      taskInspectModal.open(`Inspect: task — ${serviceName} / ${truncate(taskId, 14)}`, data.output);
    } else {
      showError(data.error || 'Erro ao inspecionar task');
    }
  }, []);

  return (
    <div className="page animate-fade-in">
      <h2 className="page-title gradient-text">Observabilidade Swarm</h2>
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
                  onClick={() => {
                    setSelectedService(s.Name || '');
                    setSelectedServiceImage(s.Image || '');
                  }}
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
                      onClick={() => setRemoveServiceTarget(name)}
                      title="Remover service"
                    >
                      <Trash2 size={12} />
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
              actions={[
                (_row: React.ReactNode[], idx: number) => {
                  const task = tasks[idx];
                  if (!task) return null;
                  const taskId = task.ID || '';
                  const serviceName = task.ServiceName || '';
                  if (!taskId) return null;
                  return (
                    <button
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-all duration-150 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20"
                      onClick={() => handleTaskInspect(taskId, serviceName)}
                      title="Inspecionar task"
                    >
                      <Eye size={11} />
                      <span>Inspect</span>
                    </button>
                  );
                },
              ]}
            />
          </DockerCard>

          <h4 className="swarm-subtitle">docker stack ls</h4>
          <DockerCard title={selectedStack ? `Stack: ${selectedStack}` : 'docker stack ls'}>
            {selectedStack === null ? (
              <DockerTable
                headers={['NAME', 'SERVICES', 'ORCHESTRATOR']}
                rows={stacks.map((s) => [
                  <button
                    key={s.Name}
                    className="service-name-link"
                    onClick={() => handleStackClick(s.Name || '')}
                  >
                    {s.Name || '-'}
                  </button>,
                  s.Services || '-',
                  s.Orchestrator || '-',
                ])}
                actions={[
                  (_row: React.ReactNode[], idx: number) => {
                    const stack = stacks[idx];
                    if (!stack) return null;
                    return (
                      <button
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-all duration-150 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                        onClick={() => setRemoveStackTarget(stack.Name || '')}
                        title="Remover stack"
                      >
                        <Trash2 size={12} />
                        <span>Remove</span>
                      </button>
                    );
                  },
                ]}
              />
            ) : (
              <>
                <div className="flex items-center gap-2 mb-3">
                  <button className="btn-secondary" onClick={handleStackBack}>
                    <ArrowLeft size={14} />
                    <span>Voltar</span>
                  </button>
                </div>
                {stackServices && stackServices.length > 0 ? (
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
                ) : (
                  <div className="muted" style={{ padding: 16, textAlign: 'center' }}>Nenhum serviço encontrado</div>
                )}
              </>
            )}
          </DockerCard>
        </div>
      </div>

      <ServiceActionModal
        isOpen={selectedService !== null}
        serviceName={selectedService || ''}
        currentImage={selectedServiceImage}
        onClose={() => { setSelectedService(null); setSelectedServiceImage(''); }}
        onScale={handleServiceScale}
        onUpdateImage={handleServiceUpdateImage}
      />

      <InspectModal
        isOpen={tokenModal.isOpen}
        title={tokenModal.title}
        jsonContent={tokenModal.jsonContent}
        onClose={tokenModal.close}
      />

      <InspectModal
        isOpen={taskInspectModal.isOpen}
        title={taskInspectModal.title}
        jsonContent={taskInspectModal.jsonContent}
        onClose={taskInspectModal.close}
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

      <ConfirmModal
        isOpen={removeServiceTarget !== null}
        title="Remover Service"
        message={`Tem certeza que deseja remover o service "${removeServiceTarget}"? Esta ação é irreversível.`}
        confirmLabel="Sim, remover"
        cancelLabel="Cancelar"
        danger
        loading={removeServiceLoading}
        onConfirm={handleServiceRemoveConfirm}
        onCancel={() => { setRemoveServiceTarget(null); setRemoveServiceLoading(false); }}
      />

      <ConfirmModal
        isOpen={removeStackTarget !== null}
        title="Remover Stack"
        message={`Tem certeza que deseja remover o stack "${removeStackTarget}"? Esta ação irá remover todos os serviços do stack.`}
        confirmLabel="Sim, remover"
        cancelLabel="Cancelar"
        danger
        loading={removeStackLoading}
        onConfirm={handleStackRemoveConfirm}
        onCancel={() => { setRemoveStackTarget(null); setRemoveStackLoading(false); }}
      />
    </div>
  );
};

export default SwarmObservabilidadePage;

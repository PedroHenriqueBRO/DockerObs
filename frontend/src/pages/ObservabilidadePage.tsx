import React, { useCallback, useState, useEffect } from 'react';
import DockerCard from '../components/Observabilidade/DockerCard';
import DockerTable from '../components/Observabilidade/DockerTable';
import StatsLiveCard from '../components/Observabilidade/StatsLiveCard';
import ActionButtons from '../components/Observabilidade/ActionButtons';
import HtopTerminal from '../components/Observabilidade/HtopTerminal';
import LoadingSpinner from '../components/Shared/LoadingSpinner';
import { useSocketContext } from '../context/SocketContext';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { useModal } from '../hooks/useModal';
import InspectModal from '../components/Shared/InspectModal';
import ConfirmModal from '../components/Shared/ConfirmModal';
import { apiGet, apiPost } from '../services/api';
import { truncate, statusClass } from '../utils/formatters';
import { AUTO_REFRESH_INTERVAL } from '../utils/constants';
import type { DockerContainer, DockerImage, DockerVolume, DockerNetwork } from '../types/docker';
import { showSuccess, showError } from '../components/Shared/ToastContainer';
import './ObservabilidadePage.css';

interface CardState {
  containers: DockerContainer[];
  containersAll: DockerContainer[];
  images: DockerImage[];
  volumes: DockerVolume[];
  networks: DockerNetwork[];
  loading: Record<string, boolean>;
}

const ObservabilidadePage: React.FC = () => {
  const { stats, subscribeStats, unsubscribeStats, connected } = useSocketContext();
  const modal = useModal();
  const [removeTarget, setRemoveTarget] = useState<{ type: string; name: string } | null>(null);
  const [removeLoading, setRemoveLoading] = useState(false);
  const [data, setData] = useState<CardState>({
    containers: [],
    containersAll: [],
    images: [],
    volumes: [],
    networks: [],
    loading: {},
  });

  const setLoading = (key: string, v: boolean) => {
    setData((prev) => ({ ...prev, loading: { ...prev.loading, [key]: v } }));
  };

  const fetchAll = useCallback(async () => {
    setLoading('all', true);
    const [ps, psAll, imgs, vols, nets] = await Promise.all([
      apiGet('/api/docker/ps'),
      apiGet('/api/docker/ps-all'),
      apiGet('/api/docker/images'),
      apiGet('/api/docker/volumes'),
      apiGet('/api/docker/networks'),
    ]);

    const parse = (res: { ok: boolean; output?: string }) => {
      if (!res.ok || !res.output) return [];
      return res.output.split('\n').filter(Boolean).map((l) => {
        try { return JSON.parse(l); } catch { return null; }
      }).filter(Boolean);
    };

    setData((prev) => ({
      ...prev,
      containers: parse(ps),
      containersAll: parse(psAll),
      images: parse(imgs),
      volumes: parse(vols),
      networks: parse(nets),
    }));
    setLoading('all', false);
  }, []);

  useAutoRefresh(fetchAll, AUTO_REFRESH_INTERVAL, true);

  // Buscar dados imediatamente na carga da página
  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    subscribeStats();
    return () => unsubscribeStats();
  }, [subscribeStats, unsubscribeStats]);

  const handleStart = async (name: string) => {
    const res = await apiPost('/api/docker/start', { container: name });
    if (res.ok) { showSuccess(`Container "${name}" iniciado`); fetchAll(); }
    else { showError(`Erro ao iniciar: ${res.error}`); }
  };

  const handleStop = async (name: string) => {
    const res = await apiPost('/api/docker/stop', { container: name });
    if (res.ok) { showSuccess(`Container "${name}" parado`); fetchAll(); }
    else { showError(`Erro ao parar: ${res.error}`); }
  };

  const handleRemove = async (type: string, name: string) => {
    setRemoveTarget({ type, name });
  };

  const handleRemoveConfirm = async () => {
    if (!removeTarget) return;
    setRemoveLoading(true);
    const { type, name } = removeTarget;
    const res = await apiPost('/api/docker/remove', { type, name });
    setRemoveTarget(null);
    setRemoveLoading(false);
    if (res.ok) { showSuccess(`${type} "${name}" removido`); fetchAll(); }
    else { showError(`Erro ao remover: ${res.error}`); }
  };

  const handleInspect = async (type: string, name: string) => {
    const res = await apiPost('/api/docker/inspect', { type, name });
    if (res.ok && res.parsed) modal.open(`Inspect: ${type} — ${name}`, res.parsed);
    else if (res.ok && res.output) modal.open(`Inspect: ${type} — ${name}`, res.output);
    else showError(`Erro ao inspecionar: ${res.error || 'sem dados'}`);
  };

  const cardActions = (type: string, items: any[]) => [
    (_row: any, idx: number) => {
      const item = items[idx];
      if (!item) return null;
      const name = type === 'image' ? (item.ID || '')
        : item.Names || (() => {
        if (!item.Repository) return '';
        let ref = item.Repository;
        if (item.Tag && item.Tag !== '<none>') ref += `:${item.Tag}`;
        if (item.Digest && item.Digest !== '<none>') ref += `@${item.Digest}`;
        return ref;
      })() || item.Name || item.ID || '';
      const status = item.State || item.status || '';
      return (
        <ActionButtons
          name={name}
          itemType={type}
          status={status}
          onStart={type === 'container' ? handleStart : undefined}
          onStop={type === 'container' ? handleStop : undefined}
          onRemove={handleRemove}
          onInspect={handleInspect}
        />
      );
    },
  ];

  return (
    <div className="page animate-fade-in">
      <h2 className="page-title gradient-text">Observabilidade Geral</h2>
      {data.loading['all'] && data.containers.length === 0 ? (
        <LoadingSpinner />
      ) : (
      <>
        {/* ── HTOP Monitor ── */}
        <div className="mb-6">
          <HtopTerminal />
        </div>
      <div className="cards-grid">
        <DockerCard title="docker ps" onRefresh={fetchAll}>
          <DockerTable
            headers={['NOME', 'IMAGEM', 'STATUS', 'PORTAS']}
            rows={data.containers.map((c) => [
              <span className={statusClass(c.State)}>{c.Names || '-'}</span>,
              truncate(c.Image, 25),
              <span className={statusClass(c.State)}>{c.State || '-'}</span>,
              c.Ports || '-',
            ])}
            actions={cardActions('container', data.containers)}
          />
        </DockerCard>

        <DockerCard title="docker container ls -a" onRefresh={fetchAll}>
          <DockerTable
            headers={['NOME', 'IMAGEM', 'STATUS', 'CRIADO']}
            rows={data.containersAll.map((c) => [
              <span className={statusClass(c.State)}>{c.Names || '-'}</span>,
              truncate(c.Image, 20),
              <span className={statusClass(c.State)}>{c.State || '-'}</span>,
              c.CreatedAt ? c.CreatedAt.substring(0, 16) : '-',
            ])}
            actions={cardActions('container', data.containersAll)}
          />
        </DockerCard>

        <DockerCard title="docker image ls" onRefresh={fetchAll}>
          <DockerTable
            headers={['REPOSITÓRIO', 'TAG', 'IMAGE ID', 'TAMANHO']}
            rows={data.images.map((img) => [
              truncate(img.Repository || '-', 20),
              img.Tag || '-',
              truncate(img.ID || '-', 14),
              img.Size || '-',
            ])}
            actions={cardActions('image', data.images)}
          />
        </DockerCard>

        <DockerCard title="docker volume ls" onRefresh={fetchAll}>
          <DockerTable
            headers={['DRIVER', 'VOLUME NAME']}
            rows={data.volumes.map((v) => [
              v.Driver || '-',
              v.Name || '-',
            ])}
            actions={cardActions('volume', data.volumes)}
          />
        </DockerCard>

        <DockerCard title="docker network ls" onRefresh={fetchAll}>
          <DockerTable
            headers={['NETWORK ID', 'NAME', 'DRIVER', 'SCOPE']}
            rows={data.networks.map((n) => [
              truncate(n.ID || '-', 14),
              n.Name || '-',
              n.Driver || '-',
              n.Scope || '-',
            ])}
            actions={cardActions('network', data.networks)}
          />
        </DockerCard>

        <DockerCard title="docker container stats" isLive>
          <StatsLiveCard stats={stats} loading={!connected} />
        </DockerCard>
      </div>
      </>
      )}

      <InspectModal
        isOpen={modal.isOpen}
        title={modal.title}
        jsonContent={modal.jsonContent}
        onClose={modal.close}
      />

      <ConfirmModal
        isOpen={removeTarget !== null}
        title={removeTarget ? `Remover ${removeTarget.type}` : ''}
        message={
          removeTarget
            ? `Tem certeza que deseja remover ${removeTarget.type === 'image' ? 'a imagem' : `o ${removeTarget.type}`} "${removeTarget.name}"? Esta ação é irreversível.`
            : ''
        }
        confirmLabel="Sim, remover"
        cancelLabel="Cancelar"
        danger
        loading={removeLoading}
        onConfirm={handleRemoveConfirm}
        onCancel={() => { setRemoveTarget(null); setRemoveLoading(false); }}
      />
    </div>
  );
};

export default ObservabilidadePage;

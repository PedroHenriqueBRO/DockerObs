import React, { useState, useEffect } from 'react';
import { X, Check, RotateCcw, Image, AlertTriangle } from 'lucide-react';
import { apiGet } from '../../services/api';
import './InspectModal.css';
import './ServiceActionModal.css';

interface AvailableImage {
  name: string;
  full: string;
}

interface ServiceActionModalProps {
  isOpen: boolean;
  serviceName: string;
  currentImage?: string;
  onClose: () => void;
  onScale: (service: string, replicas: string) => Promise<void>;
  onUpdateImage: (service: string, image: string) => Promise<void>;
}

const ServiceActionModal: React.FC<ServiceActionModalProps> = ({
  isOpen,
  serviceName,
  currentImage,
  onClose,
  onScale,
  onUpdateImage,
}) => {
  const [scaleEnabled, setScaleEnabled] = useState(false);
  const [replicas, setReplicas] = useState('');
  const [updateImageEnabled, setUpdateImageEnabled] = useState(false);
  const [imageName, setImageName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [availableImages, setAvailableImages] = useState<AvailableImage[]>([]);
  const [imagesLoading, setImagesLoading] = useState(false);
  const [warningRepoChange, setWarningRepoChange] = useState(false);

  // Fetch image list when toggle is activated
  useEffect(() => {
    if (!updateImageEnabled) return;
    setImagesLoading(true);
    setWarningRepoChange(false);
    (async () => {
      const data = await apiGet('/api/docker/images');
      if (data.ok && data.output) {
        const lines = data.output.split('\n').filter(Boolean);
        const imgs = lines.map((l) => {
          try {
            const img = JSON.parse(l);
            const repo = img.Repository || '';
            const tag = img.Tag && img.Tag !== '<none>' ? img.Tag : 'latest';
            if (!repo) return null;
            return { name: `${repo}:${tag}`, full: `${repo}:${tag}` };
          } catch { return null; }
        }).filter(Boolean) as AvailableImage[];
        setAvailableImages(imgs);
      }
      setImagesLoading(false);
    })();
  }, [updateImageEnabled]);

  if (!isOpen) return null;

  const canConfirm = (scaleEnabled && replicas.trim()) || (updateImageEnabled && imageName.trim());

  const doUpdateImage = async () => {
    setLoading(true);
    setError('');
    try {
      await onUpdateImage(serviceName, imageName.trim());
      setScaleEnabled(false);
      setReplicas('');
      setUpdateImageEnabled(false);
      setImageName('');
      setWarningRepoChange(false);
      onClose();
    } catch (e) {
      setError('Erro ao executar ação');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (updateImageEnabled && imageName.trim() && currentImage) {
      const currentRepo = currentImage.split(':')[0] || '';
      const newRepo = imageName.trim().split(':')[0] || '';
      if (currentRepo && newRepo && currentRepo !== newRepo && !warningRepoChange) {
        setWarningRepoChange(true);
        return;
      }
    }

    setLoading(true);
    setError('');
    try {
      if (scaleEnabled && replicas.trim()) {
        await onScale(serviceName, replicas.trim());
      }
      if (updateImageEnabled && imageName.trim()) {
        await onUpdateImage(serviceName, imageName.trim());
      }
      setScaleEnabled(false);
      setReplicas('');
      setUpdateImageEnabled(false);
      setImageName('');
      setWarningRepoChange(false);
      onClose();
    } catch (e) {
      setError('Erro ao executar ação');
    } finally {
      setLoading(false);
    }
  };

  const forceUpdateImage = async () => {
    setWarningRepoChange(false);
    await doUpdateImage();
  };

  const handleClose = () => {
    setScaleEnabled(false);
    setReplicas('');
    setUpdateImageEnabled(false);
    setImageName('');
    setError('');
    setWarningRepoChange(false);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-content service-action-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Service: {serviceName}</h3>
          <button className="modal-close" onClick={handleClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {error && (
            <div className="service-action-error">
              {error}
            </div>
          )}

          {/* Repo change warning */}
          {warningRepoChange && (
            <div className="service-action-repo-warning">
              <AlertTriangle size={20} />
              <div>
                <strong>Atenção!</strong> Você está trocando de repositório:<br />
                <code>{currentImage}</code> → <code>{imageName}</code><br />
                <span>Tem certeza que deseja fazer isso?</span>
                <div className="repo-warning-buttons">
                  <button className="btn-danger" onClick={forceUpdateImage}>
                    Sim, trocar mesmo assim
                  </button>
                  <button className="btn-secondary" onClick={() => setWarningRepoChange(false)}>
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Scale Group */}
          <div className={`service-action-group ${scaleEnabled ? 'active' : ''}`}>
            <label className="service-action-toggle-label">
              <input
                type="checkbox"
                className="service-action-toggle-input"
                checked={scaleEnabled}
                onChange={(e) => setScaleEnabled(e.target.checked)}
              />
              <span className="service-action-toggle-slider" />
            </label>
            <div className="service-action-content">
              <div className="service-action-header">
                <RotateCcw size={14} className="service-action-icon" />
                <span className="service-action-label">Escalar Réplicas</span>
              </div>
              <p className="service-action-desc">
                Altera o número de réplicas do serviço via <code>docker service scale</code>
              </p>
              {scaleEnabled && (
                <input
                  type="number"
                  min="0"
                  className="service-action-input"
                  placeholder="Número de réplicas (ex: 5)"
                  value={replicas}
                  onChange={(e) => setReplicas(e.target.value)}
                  autoFocus
                />
              )}
            </div>
          </div>

          {/* Update Image Group */}
          <div className={`service-action-group ${updateImageEnabled ? 'active' : ''}`}>
            <label className="service-action-toggle-label">
              <input
                type="checkbox"
                className="service-action-toggle-input"
                checked={updateImageEnabled}
                onChange={(e) => setUpdateImageEnabled(e.target.checked)}
              />
              <span className="service-action-toggle-slider" />
            </label>
            <div className="service-action-content">
              <div className="service-action-header">
                <Image size={14} className="service-action-icon" />
                <span className="service-action-label">Atualizar Imagem</span>
              </div>
              <p className="service-action-desc">
                Atualiza a imagem do serviço via <code>docker service update --image</code>
              </p>
              {currentImage && (
                <div className="service-action-current-image">
                  Imagem atual: <code>{currentImage}</code>
                </div>
              )}
              {updateImageEnabled && (
                <>
                  <input
                    type="text"
                    className="service-action-input"
                    placeholder="Digite ou selecione uma imagem abaixo"
                    value={imageName}
                    onChange={(e) => { setImageName(e.target.value); setWarningRepoChange(false); }}
                  />

                  {imagesLoading ? (
                    <div className="service-action-loading">Carregando imagens...</div>
                  ) : (
                    <div className="service-action-image-list">
                      {availableImages
                        .filter((img) => !imageName || img.name.toLowerCase().includes(imageName.toLowerCase()))
                        .map((img) => (
                          <div
                            key={img.full}
                            className={`service-action-image-item ${imageName === img.full ? 'selected' : ''}`}
                            onClick={() => { setImageName(img.full); setWarningRepoChange(false); }}
                          >
                            <Image size={14} />
                            <span>{img.name}</span>
                          </div>
                        ))}
                      {availableImages.length === 0 && (
                        <div className="service-action-loading">Nenhuma imagem disponível</div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn-secondary" onClick={handleClose}>
            Cancelar
          </button>
          <button
            className="btn-primary"
            onClick={handleConfirm}
            disabled={!canConfirm || loading}
          >
            {loading ? (
              <>
                <RotateCcw size={14} className="spin" />
                <span>Executando...</span>
              </>
            ) : (
              <>
                <Check size={14} />
                <span>Confirmar</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ServiceActionModal;

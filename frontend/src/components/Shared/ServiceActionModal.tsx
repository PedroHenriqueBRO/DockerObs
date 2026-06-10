import React, { useState } from 'react';
import { X, Check, RotateCcw, Image } from 'lucide-react';
import './InspectModal.css';
import './ServiceActionModal.css';

interface ServiceActionModalProps {
  isOpen: boolean;
  serviceName: string;
  onClose: () => void;
  onScale: (service: string, replicas: string) => Promise<void>;
  onUpdateImage: (service: string, image: string) => Promise<void>;
}

const ServiceActionModal: React.FC<ServiceActionModalProps> = ({
  isOpen,
  serviceName,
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

  if (!isOpen) return null;

  const canConfirm = (scaleEnabled && replicas.trim()) || (updateImageEnabled && imageName.trim());

  const handleConfirm = async () => {
    setLoading(true);
    setError('');
    try {
      if (scaleEnabled && replicas.trim()) {
        await onScale(serviceName, replicas.trim());
      }
      if (updateImageEnabled && imageName.trim()) {
        await onUpdateImage(serviceName, imageName.trim());
      }
      // Reset and close
      setScaleEnabled(false);
      setReplicas('');
      setUpdateImageEnabled(false);
      setImageName('');
      onClose();
    } catch (e) {
      setError('Erro ao executar ação');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setScaleEnabled(false);
    setReplicas('');
    setUpdateImageEnabled(false);
    setImageName('');
    setError('');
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
              {updateImageEnabled && (
                <input
                  type="text"
                  className="service-action-input"
                  placeholder="Nome da imagem (ex: nginx:latest)"
                  value={imageName}
                  onChange={(e) => setImageName(e.target.value)}
                  autoFocus
                />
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

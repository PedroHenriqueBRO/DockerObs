import React, { useState, useCallback } from 'react';
import { X, Copy, Check } from 'lucide-react';
import './InspectModal.css';
import { showError } from './ToastContainer';

interface InspectModalProps {
  isOpen: boolean;
  title: string;
  jsonContent: string;
  onClose: () => void;
}

const InspectModal: React.FC<InspectModalProps> = ({ isOpen, title, jsonContent, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [imgError, setImgError] = useState(false);

  // Hooks SEMPRE antes do early return (regra dos hooks do React)
  const handleCopy = useCallback(async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(jsonContent);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = jsonContent;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      showError('Não foi possível copiar o conteúdo');
    }
  }, [jsonContent]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button className="modal-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          <pre className="json-display">{jsonContent}</pre>
        </div>
        <div className="modal-footer">
          <button className={`btn-secondary ${copied ? 'btn-copied' : ''}`} onClick={handleCopy}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? 'Copiado!' : 'Copiar'}</span>
          </button>
          <button className="btn-secondary" onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};

export default InspectModal;

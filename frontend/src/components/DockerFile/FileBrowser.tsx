import React, { useState, useCallback } from 'react';
import {
  FolderPlus,
  FilePlus,
  Trash2,
  Folder,
  FileCode,
  ChevronRight,
} from 'lucide-react';
import { apiGet, apiPost } from '../../services/api';
import type { FileEntry, SectionKey } from '../../types/docker';
import { showSuccess, showError } from '../Shared/ToastContainer';
import ConfirmModal from '../Shared/ConfirmModal';
import './FileBrowser.css';

interface FileBrowserProps {
  section: SectionKey;
  pwd: string;
  onPwdChange: (pwd: string) => void;
  onFileSelect: (path: string, name: string) => void;
  refreshKey?: number;
  selectedFileName?: string;
  onFileDeselect?: () => void;
}

const FileBrowser: React.FC<FileBrowserProps> = ({
  section,
  pwd,
  onPwdChange,
  onFileSelect,
  refreshKey,
  selectedFileName,
  onFileDeselect,
}) => {
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [rmMode, setRmMode] = useState(false);
  const [newFolder, setNewFolder] = useState('');
  const [newFile, setNewFile] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ name: string; isDir: boolean } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [basePath, setBasePath] = useState('');

  // Remove segmentos consecutivos duplicados do pwd (rede de segurança)
  const cleanPwd = pwd.split('/').filter((s, i, arr) => i === 0 || s !== arr[i-1]).join('/');

  const loadList = useCallback(async () => {
    setLoading(true);
    const apiPwd = pwd.split('/').filter((s, i, arr) => i === 0 || s !== arr[i-1]).join('/');
    const data = await apiGet(`/api/files/list?section=${section}&path=${encodeURIComponent(apiPwd)}`);
    if (data.ok && data.entries) {
      setEntries(data.entries);
      if (data.base_path) setBasePath(data.base_path);
    } else {
      setEntries([]);
    }
    setLoading(false);
  }, [section, pwd]);

  React.useEffect(() => { loadList(); }, [loadList, refreshKey]);

  const navigateDir = async (name: string) => {
    if (name === '..') {
      const parts = cleanPwd.split('/').filter(Boolean);
      parts.pop();
      const newPath = parts.join('/');
      if (newPath.startsWith('..')) {
        showError('Não é possível navegar acima do diretório base');
        return;
      }
      onPwdChange(newPath);
    } else {
      const lastSegment = cleanPwd.split('/').filter(Boolean).pop();
      if (lastSegment === name) return; // já está nesta pasta
      onPwdChange(cleanPwd ? `${cleanPwd}/${name}` : name);
    }
  };

  const handleCreateFolder = async () => {
    if (!newFolder.trim()) { showError('Digite um nome para a pasta'); return; }
    const path = cleanPwd ? `${cleanPwd}/${newFolder.trim()}` : newFolder.trim();
    const res = await apiPost('/api/files/mkdir', { section, path });
    if (res.ok) { showSuccess(`Pasta "${newFolder}" criada`); setNewFolder(''); loadList(); }
    else { showError(`Erro: ${res.error}`); }
  };

  const handleCreateFile = async () => {
    let name = newFile.trim();
    if (!name) name = 'Dockerfile';
    const path = cleanPwd ? `${cleanPwd}/${name}` : name;
    const res = await apiPost('/api/files/create', { section, path, template: 'dockerfile' });
    if (res.ok) { showSuccess(`"${name}" criado`); setNewFile(''); loadList(); onFileSelect(path, name); }
    else { showError(`Erro: ${res.error}`); }
  };

  const handleDeleteClick = (name: string, isDir: boolean) => {
    setDeleteTarget({ name, isDir });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    const { name, isDir } = deleteTarget;
    const fullPath = cleanPwd ? `${cleanPwd}/${name}` : name;
    setDeleteTarget(null);
    const res = await apiPost('/api/files/remove', { section, path: fullPath, recursive: isDir });
    setDeleteLoading(false);
    if (res.ok) { showSuccess(`"${name}" removido`); loadList(); onFileDeselect?.(); }
    else { showError(`Erro: ${res.error}`); }
  };

  const dirs = entries.filter((e) => e.is_dir);
  const files = entries.filter((e) => !e.is_dir);

  return (
    <>
      <div className="file-browser">
        <div className="file-pwd" title="Clique para copiar">
        <ChevronRight size={12} />
        <span
          className="file-pwd-path"
          onClick={(e) => {
            const sel = window.getSelection();
            const range = document.createRange();
            range.selectNodeContents(e.currentTarget);
            sel?.removeAllRanges();
            sel?.addRange(range);
          }}
        >
          {basePath ? `${basePath}/${cleanPwd}${selectedFileName ? `/${selectedFileName}` : ''}` : `/${cleanPwd || ''}`}
        </span>
      </div>

      <div className="file-list">
        {loading && <div className="file-loading">Carregando...</div>}
        {!loading && cleanPwd && (
          <div className="file-item dir-item" onClick={() => { navigateDir('..'); onFileDeselect?.(); }}>
            <ChevronRight size={14} className="file-icon-dir" />
            <span className="file-name">..</span>
          </div>
        )}
        {dirs.map((d) => (
          <div key={d.name} className={`file-item dir-item ${rmMode ? 'rm-active' : ''}`}
            onClick={() => rmMode ? handleDeleteClick(d.name, true) : (navigateDir(d.name), onFileDeselect?.())}>
            <Folder size={14} className="file-icon-dir" />
            <span className="file-name">{d.name}</span>
            {rmMode && <Trash2 size={12} className="file-rm-icon" />}
          </div>
        ))}
        {files.map((f) => (
          <div key={f.name} className={`file-item file-item-entry ${rmMode ? 'rm-active' : ''}`}
            onClick={() => rmMode ? handleDeleteClick(f.name, false) : onFileSelect(cleanPwd ? `${cleanPwd}/${f.name}` : f.name, f.name)}>
            <FileCode size={14} className="file-icon-file" />
            <span className="file-name">{f.name}</span>
            {rmMode && <Trash2 size={12} className="file-rm-icon" />}
          </div>
        ))}
        {!loading && entries.length === 0 && (
          <div className="file-empty">Pasta vazia</div>
        )}
      </div>

      <div className="file-actions">
        <div className="file-action-row">
          <input
            type="text"
            placeholder="Nome da pasta"
            value={newFolder}
            onChange={(e) => setNewFolder(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreateFolder()}
            className="file-input"
          />
          <button className="file-btn" onClick={handleCreateFolder} title="Criar pasta">
            <FolderPlus size={14} />
          </button>
        </div>
        <div className="file-action-row">
          <input
            type="text"
            placeholder="Nome do arquivo"
            value={newFile}
            onChange={(e) => setNewFile(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreateFile()}
            className="file-input"
          />
          <button className="file-btn" onClick={handleCreateFile} title="Criar arquivo">
            <FilePlus size={14} />
          </button>
        </div>
        <div className="file-action-row rm-row">
          <label className="rm-toggle">
            <input type="checkbox" checked={rmMode} onChange={() => setRmMode(!rmMode)} />
            <Trash2 size={12} />
            <span>-rm</span>
          </label>
        </div>
      </div>
      </div>

      <ConfirmModal
        isOpen={deleteTarget !== null}
        title={deleteTarget?.isDir ? 'Excluir Pasta' : 'Excluir Arquivo'}
        message={
          deleteTarget
            ? deleteTarget.isDir
              ? `Tem certeza que deseja excluir a pasta "${deleteTarget.name}" e todo seu conteúdo? Esta ação é irreversível.`
              : `Tem certeza que deseja excluir o arquivo "${deleteTarget.name}"? Esta ação é irreversível.`
            : ''
        }
        confirmLabel="Sim, excluir"
        cancelLabel="Cancelar"
        danger
        loading={deleteLoading}
        onConfirm={handleDeleteConfirm}
        onCancel={() => { setDeleteTarget(null); setDeleteLoading(false); }}
      />
    </>
  );
};

export default FileBrowser;

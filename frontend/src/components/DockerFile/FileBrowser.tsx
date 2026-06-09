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
import './FileBrowser.css';

interface FileBrowserProps {
  section: SectionKey;
  pwd: string;
  onPwdChange: (pwd: string) => void;
  onFileSelect: (path: string, name: string) => void;
  refreshKey?: number;
}

const FileBrowser: React.FC<FileBrowserProps> = ({
  section,
  pwd,
  onPwdChange,
  onFileSelect,
  refreshKey,
}) => {
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [rmMode, setRmMode] = useState(false);
  const [newFolder, setNewFolder] = useState('');
  const [newFile, setNewFile] = useState('');

  const loadList = useCallback(async () => {
    setLoading(true);
    const data = await apiGet(`/api/files/list?section=${section}&path=${encodeURIComponent(pwd)}`);
    if (data.ok && data.entries) {
      setEntries(data.entries);
    } else {
      setEntries([]);
    }
    setLoading(false);
  }, [section, pwd]);

  React.useEffect(() => { loadList(); }, [loadList, refreshKey]);

  const navigateDir = async (name: string) => {
    if (name === '..') {
      const parts = pwd.split('/').filter(Boolean);
      parts.pop();
      const newPath = parts.join('/');
      if (newPath.startsWith('..')) {
        showError('Não é possível navegar acima do diretório base');
        return;
      }
      onPwdChange(newPath);
    } else {
      onPwdChange(pwd ? `${pwd}/${name}` : name);
    }
  };

  const handleCreateFolder = async () => {
    if (!newFolder.trim()) { showError('Digite um nome para a pasta'); return; }
    const path = pwd ? `${pwd}/${newFolder.trim()}` : newFolder.trim();
    const res = await apiPost('/api/files/mkdir', { section, path });
    if (res.ok) { showSuccess(`Pasta "${newFolder}" criada`); setNewFolder(''); loadList(); }
    else { showError(`Erro: ${res.error}`); }
  };

  const handleCreateFile = async () => {
    let name = newFile.trim();
    if (!name) name = 'Dockerfile';
    const path = pwd ? `${pwd}/${name}` : name;
    const res = await apiPost('/api/files/create', { section, path, template: 'dockerfile' });
    if (res.ok) { showSuccess(`"${name}" criado`); setNewFile(''); loadList(); onFileSelect(path, name); }
    else { showError(`Erro: ${res.error}`); }
  };

  const handleDelete = async (name: string, isDir: boolean) => {
    const fullPath = pwd ? `${pwd}/${name}` : name;
    const msg = isDir ? `Excluir pasta "${name}" e todo seu conteúdo?` : `Excluir arquivo "${name}"?`;
    if (!confirm(`⊘ ${msg}`)) return;
    const res = await apiPost('/api/files/remove', { section, path: fullPath, recursive: isDir });
    if (res.ok) { showSuccess(`"${name}" removido`); loadList(); }
    else { showError(`Erro: ${res.error}`); }
  };

  const dirs = entries.filter((e) => e.is_dir);
  const files = entries.filter((e) => !e.is_dir);

  return (
    <div className="file-browser">
      <div className="file-pwd">
        <ChevronRight size={12} />
        <span>/{(pwd || '')}</span>
      </div>

      <div className="file-list">
        {loading && <div className="file-loading">Carregando...</div>}
        {!loading && pwd && (
          <div className="file-item dir-item" onClick={() => navigateDir('..')}>
            <ChevronRight size={14} className="file-icon-dir" />
            <span className="file-name">..</span>
          </div>
        )}
        {dirs.map((d) => (
          <div key={d.name} className={`file-item dir-item ${rmMode ? 'rm-active' : ''}`}
            onClick={() => rmMode ? handleDelete(d.name, true) : navigateDir(d.name)}>
            <Folder size={14} className="file-icon-dir" />
            <span className="file-name">{d.name}</span>
            {rmMode && <Trash2 size={12} className="file-rm-icon" />}
          </div>
        ))}
        {files.map((f) => (
          <div key={f.name} className={`file-item file-item-entry ${rmMode ? 'rm-active' : ''}`}
            onClick={() => rmMode ? handleDelete(f.name, false) : onFileSelect(pwd ? `${pwd}/${f.name}` : f.name, f.name)}>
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
  );
};

export default FileBrowser;

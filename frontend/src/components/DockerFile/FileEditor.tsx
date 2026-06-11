import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Save, Hammer, Play, Square } from 'lucide-react';
import { apiGet, apiPost } from '../../services/api';
import { showSuccess, showError } from '../Shared/ToastContainer';
import { SAVE_DELAY } from '../../utils/constants';
import { useSocket } from '../../hooks/useSocket';
import './FileEditor.css';

interface FileEditorProps {
  section: string;
  filePath: string | null;
  fileName: string;
  onClose: () => void;
}

const FileEditor: React.FC<FileEditorProps> = ({ section, filePath, fileName, onClose }) => {
  const [content, setContent] = useState('');
  const [saveStatus, setSaveStatus] = useState('');
  const [tag, setTag] = useState('');
  const [flagT, setFlagT] = useState(false);
  const [flagF, setFlagF] = useState(false);
  const [dockerfilePath, setDockerfilePath] = useState('');
  const [contextPath, setContextPath] = useState('');
  const saveTimer = useRef<ReturnType<typeof setTimeout>>();
  const { buildOutput, composeOutput, deployOutput, emitBuild, emitComposeUp, emitComposeDown, emitDeploy } = useSocket();

  // Compose flags
  const [flagD, setFlagD] = useState(false);
  const [flagBuild, setFlagBuild] = useState(false);
  const [flagForceRecreate, setFlagForceRecreate] = useState(false);

  // Swarm deploy flags
  const [stackName, setStackName] = useState('');

  const logOutput =
    section === 'dockerfile' ? buildOutput :
    section === 'compose' ? composeOutput :
    section === 'swarm' ? deployOutput : null;

  // Load file content
  useEffect(() => {
    if (!filePath) return;
    (async () => {
      const data = await apiGet(`/api/files/read?section=${section}&path=${encodeURIComponent(filePath)}`);
      if (data.ok && data.content !== undefined) {
        setContent(data.content);
        setSaveStatus('✔ Carregado');
      } else {
        showError(`Erro ao abrir: ${data.error}`);
      }
    })();
  }, [filePath, section]);

  const handleChange = (val: string) => {
    setContent(val);
    setSaveStatus('✎ Editando...');
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => handleSave(val), SAVE_DELAY);
  };

  const handleSave = async (val?: string) => {
    if (!filePath) return;
    const c = val ?? content;
    const data = await apiPost('/api/files/save', { section, path: filePath, content: c });
    setSaveStatus(data.ok ? '✔ Salvo' : '✗ Erro ao salvar');
  };

  const handleBuild = () => {
    const workdir = filePath ? filePath.split('/').slice(0, -1).join('/') : '';
    emitBuild({
      section,
      workdir,
      tag: flagT ? tag : '',
      dockerfile: flagF ? dockerfilePath : '',
      context: contextPath || '',
    });
  };

  const handleComposeUp = () => {
    if (!filePath) { showError('Selecione um arquivo Compose primeiro'); return; }
    emitComposeUp({ file: filePath, flags: { d: flagD, build: flagBuild, force_recreate: flagForceRecreate } });
  };

  const handleComposeDown = () => {
    if (!filePath) { showError('Selecione um arquivo Compose primeiro'); return; }
    emitComposeDown({ file: filePath });
  };

  const handleSwarmDeploy = () => {
    if (!stackName) { showError('Informe o nome do stack'); return; }
    if (!filePath) { showError('Selecione um arquivo Swarm primeiro'); return; }
    emitDeploy({ file: filePath, stack_name: stackName });
  };

  return (
    <div className="file-editor">
      <div className="editor-toolbar">
        <span className="editor-filename">{fileName}</span>
        <span className="editor-save-status">{saveStatus}</span>
        <button className="editor-save-btn" onClick={() => handleSave()} title="Salvar">
          <Save size={14} />
        </button>
      </div>

      <textarea
        className="code-editor"
        value={content}
        onChange={(e) => handleChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Tab') {
            e.preventDefault();
            const textarea = e.currentTarget;
            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;

            // Shift+Tab: remove 2 spaces before cursor (de-indent)
            if (e.shiftKey) {
              const before = content.substring(0, start);
              if (before.endsWith('  ')) {
                const newVal = before.slice(0, -2) + content.substring(end);
                setContent(newVal);
                setSaveStatus('✎ Editando...');
                requestAnimationFrame(() => {
                  textarea.selectionStart = textarea.selectionEnd = start - 2;
                });
                if (saveTimer.current) clearTimeout(saveTimer.current);
                saveTimer.current = setTimeout(() => handleSave(newVal), SAVE_DELAY);
              }
              return;
            }

            // Tab: insert 2 spaces
            const newVal = content.substring(0, start) + '  ' + content.substring(end);
            setContent(newVal);
            setSaveStatus('✎ Editando...');
            requestAnimationFrame(() => {
              textarea.selectionStart = textarea.selectionEnd = start + 2;
            });
            if (saveTimer.current) clearTimeout(saveTimer.current);
            saveTimer.current = setTimeout(() => handleSave(newVal), SAVE_DELAY);
          }
        }}
        spellCheck={false}
      />

      {/* Build panel (DockerFile) */}
      {section === 'dockerfile' && (
        <div className="editor-panel-bottom">
          <h4 className="panel-title">Build</h4>
          <div className="panel-flags">
            <label className="flag-check">
              <input type="checkbox" checked={flagT} onChange={() => setFlagT(!flagT)} />
              <span>-t</span>
              <input type="text" value={tag} onChange={(e) => setTag(e.target.value)} placeholder="nome:tag" className="flag-input" />
            </label>
            <label className="flag-check">
              <input type="checkbox" checked={flagF} onChange={() => setFlagF(!flagF)} />
              <span>-f</span>
              <input type="text" value={dockerfilePath} onChange={(e) => setDockerfilePath(e.target.value)} placeholder="caminho/Dockerfile" className="flag-input" />
            </label>
            <label className="flag-check">
              <span>Context:</span>
              <input type="text" value={contextPath} onChange={(e) => setContextPath(e.target.value)} placeholder="caminho/contexto" className="flag-input" />
            </label>
          </div>
          <button className="btn-primary" onClick={handleBuild}>
            <Hammer size={14} />
            <span>BUILD</span>
          </button>
          {logOutput && (
            <div className="build-log">
              <pre className="log-output">{logOutput.line}</pre>
              {logOutput.done && (
                <div className={logOutput.exit_code === 0 ? 'log-success' : 'log-error'}>
                  {logOutput.exit_code === 0 ? '✓ Build concluído!' : `✗ Build falhou (exit: ${logOutput.exit_code})`}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Compose panel */}
      {section === 'compose' && (
        <div className="editor-panel-bottom">
          <div className="panel-flags">
            <label className="flag-check">
              <input type="checkbox" checked={flagD} onChange={() => setFlagD(!flagD)} />
              <span>-d</span>
            </label>
            <label className="flag-check">
              <input type="checkbox" checked={flagBuild} onChange={() => setFlagBuild(!flagBuild)} />
              <span>--build</span>
            </label>
            <label className="flag-check">
              <input type="checkbox" checked={flagForceRecreate} onChange={() => setFlagForceRecreate(!flagForceRecreate)} />
              <span>--force-recreate</span>
            </label>
          </div>
          <div className="panel-buttons">
            <button className="btn-primary" onClick={handleComposeUp}>
              <Play size={14} />
              <span>UP</span>
            </button>
            <button className="btn-danger" onClick={handleComposeDown}>
              <Square size={14} />
              <span>DOWN</span>
            </button>
          </div>
          {logOutput && (
            <div className="build-log">
              <pre className="log-output">{logOutput.line}</pre>
              {logOutput.done && (
                <div className={logOutput.exit_code === 0 ? 'log-success' : 'log-error'}>
                  {logOutput.exit_code === 0 ? '✓ Compose concluído!' : `✗ Falhou (exit: ${logOutput.exit_code})`}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Swarm Deploy panel */}
      {section === 'swarm' && (
        <div className="editor-panel-bottom">
          <h4 className="panel-title">Deploy</h4>
          <div className="panel-flags">
            <div className="flag-check">
              <span>Stack name:</span>
              <input type="text" value={stackName} onChange={(e) => setStackName(e.target.value)} placeholder="meu-stack" className="flag-input" />
            </div>
          </div>
          <button className="btn-primary" onClick={handleSwarmDeploy}>
            <Hammer size={14} />
            <span>DEPLOY</span>
          </button>
          {logOutput && (
            <div className="build-log">
              <pre className="log-output">{logOutput.line}</pre>
              {logOutput.done && (
                <div className={logOutput.exit_code === 0 ? 'log-success' : 'log-error'}>
                  {logOutput.exit_code === 0 ? '✓ Deploy concluído!' : `✗ Deploy falhou (exit: ${logOutput.exit_code})`}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default FileEditor;

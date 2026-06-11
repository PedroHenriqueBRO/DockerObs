import React, { useState, useCallback } from 'react';
import FileBrowser from '../components/DockerFile/FileBrowser';
import FileEditor from '../components/DockerFile/FileEditor';
import './DockerFilePage.css';

const DockerFilePage: React.FC = () => {
  const [pwd, setPwd] = useState('');
  const [currentFile, setCurrentFile] = useState<{ path: string; name: string } | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleFileSelect = useCallback((path: string, name: string) => {
    setCurrentFile({ path, name });
  }, []);

  return (
    <div className="page animate-fade-in">
      <h2 className="page-title gradient-text">DockerFile</h2>
      <div className="file-manager-layout">
        <FileBrowser
          section="dockerfile"
          pwd={pwd}
          onPwdChange={(p) => {
            const segs = p.split('/').filter(Boolean);
            const deduped = segs.filter((s, i) => i === 0 || s !== segs[i-1]);
            setPwd(deduped.join('/'));
            setRefreshKey((k) => k + 1);
            setCurrentFile(null);
          }}
          onFileSelect={handleFileSelect}
          refreshKey={refreshKey}
          selectedFileName={currentFile?.name}
          onFileDeselect={() => setCurrentFile(null)}
        />
        {currentFile ? (
          <FileEditor
            section="dockerfile"
            filePath={currentFile.path}
            fileName={currentFile.name}
            onClose={() => setCurrentFile(null)}
          />
        ) : (
          <div className="no-file-selected">
            <div className="no-file-content">
              <span className="no-file-icon">▣</span>
              <p>Selecione um arquivo para editar</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DockerFilePage;

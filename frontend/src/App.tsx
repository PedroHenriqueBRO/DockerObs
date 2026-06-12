import React, { useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Sidebar from './components/Layout/Sidebar';
import Footer from './components/Layout/Footer';
import CommandPalette from './components/Shared/CommandPalette';
import ObservabilidadePage from './pages/ObservabilidadePage';
import DockerFilePage from './pages/DockerFilePage';
import ComposePage from './pages/ComposePage';
import SwarmObservabilidadePage from './pages/SwarmObservabilidadePage';
import SwarmTopologiaPage from './pages/SwarmTopologiaPage';
import SwarmFilesPage from './pages/SwarmFilesPage';
import ContainerLogsPage from './pages/ContainerLogsPage';
import DockerExecPage from './pages/DockerExecPage';
import ToastContainer from './components/Shared/ToastContainer';
import { SocketProvider, useSocketContext } from './context/SocketContext';

const PageWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const key = location.pathname;

  return (
    <div key={key} className="flex-1 flex flex-col animate-[fadeIn_0.2s_ease-out]">
      {children}
    </div>
  );
};

const AppContent: React.FC = () => {
  const socketCtx = useSocketContext();

  useEffect(() => {
    (window as any).__dockerobs_socket = {
      ...socketCtx,
      execLines: socketCtx.execLines,
      execRawData: socketCtx.execRawData,
      execDoneRef: socketCtx.execDoneRef,
    };
  }, [socketCtx]);

  return (
    <div className="flex h-screen overflow-hidden bg-whale-950">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <main className="flex-1 overflow-y-auto p-6 lg:p-7 flex flex-col">
          <Routes>
            <Route path="/" element={<Navigate to="/observabilidade" replace />} />
            <Route
              path="/observabilidade"
              element={
                <PageWrapper>
                  <ObservabilidadePage />
                </PageWrapper>
              }
            />
            <Route
              path="/dockerfile"
              element={
                <PageWrapper>
                  <DockerFilePage />
                </PageWrapper>
              }
            />
            <Route
              path="/compose"
              element={
                <PageWrapper>
                  <ComposePage />
                </PageWrapper>
              }
            />
            <Route path="/swarm" element={<Navigate to="/swarm/observabilidade" replace />} />
            <Route
              path="/swarm/observabilidade"
              element={
                <PageWrapper>
                  <SwarmObservabilidadePage />
                </PageWrapper>
              }
            />
            <Route
              path="/swarm/files"
              element={
                <PageWrapper>
                  <SwarmFilesPage />
                </PageWrapper>
              }
            />
            <Route
              path="/swarm/topologia"
              element={
                <PageWrapper>
                  <SwarmTopologiaPage />
                </PageWrapper>
              }
            />
            <Route
              path="/container-logs"
              element={
                <PageWrapper>
                  <ContainerLogsPage />
                </PageWrapper>
              }
            />
            <Route
              path="/docker-exec"
              element={
                <PageWrapper>
                  <DockerExecPage />
                </PageWrapper>
              }
            />
          </Routes>
        </main>
        <Footer />
      </div>
      <ToastContainer />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <HashRouter>
      <SocketProvider>
        <AppContent />
        <CommandPalette />
      </SocketProvider>
    </HashRouter>
  );
};

export default App;

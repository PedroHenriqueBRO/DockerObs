import React, { useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Sidebar from './components/Layout/Sidebar';
import Footer from './components/Layout/Footer';
import ObservabilidadePage from './pages/ObservabilidadePage';
import DockerFilePage from './pages/DockerFilePage';
import ComposePage from './pages/ComposePage';
import SwarmPage from './pages/SwarmPage';
import ToastContainer from './components/Shared/ToastContainer';
import { useSocket } from './hooks/useSocket';
import { SocketProvider } from './context/SocketContext';
import './styles/globals.css';
import './styles/animations.css';
import './App.css';

const PageWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const key = location.pathname;

  return (
    <div key={key} className="page-wrapper animate-fade-in">
      {children}
    </div>
  );
};

const AppContent: React.FC = () => {
  const socket = useSocket();

  useEffect(() => {
    // Update ConnectionStatus in Sidebar via socket connection state
    // The ConnectionStatus component inside Sidebar uses a context or prop
    // We'll use a simple approach: store connection in window
    (window as any).__dockerobs_socket = socket;
  }, [socket]);

  return (
    <div id="app-layout">
      <Sidebar />
      <div id="content-area">
        <main id="main-content">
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
            <Route
              path="/swarm"
              element={
                <PageWrapper>
                  <SwarmPage />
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
      <AppContent />
    </HashRouter>
  );
};

export default App;

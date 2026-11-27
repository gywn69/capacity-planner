import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ScenarioProvider } from './context/ScenarioContext';
import { AppShell } from './components/layout/AppShell';
import { OperationsPage } from './pages/OperationsPage';
import { ForecastLabPage } from './pages/ForecastLabPage';
import { GeologyPage } from './pages/GeologyPage';
import { MetoceanPage } from './pages/MetoceanPage';
import { DecisionsPage } from './pages/DecisionsPage';
import { EvidenceCenterPage } from './pages/EvidenceCenterPage';

export const App: React.FC = () => (
  <ScenarioProvider>
    <AppShell>
      <Routes>
        <Route path="/" element={<OperationsPage />} />
        <Route path="/forecast" element={<ForecastLabPage />} />
        <Route path="/geology" element={<GeologyPage />} />
        <Route path="/metocean" element={<MetoceanPage />} />
        <Route path="/decisions" element={<DecisionsPage />} />
        <Route path="/evidence" element={<EvidenceCenterPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  </ScenarioProvider>
);

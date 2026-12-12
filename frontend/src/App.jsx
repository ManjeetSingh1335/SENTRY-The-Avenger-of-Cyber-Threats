import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import SocLayout from './components/layout/SocLayout';
import { SentryProvider } from './context/SentryContext';
import AdversarialLabPage from './pages/AdversarialLabPage';
import AiInvestigatorPage from './pages/AiInvestigatorPage';
import AttackGraphPage from './pages/AttackGraphPage';
import CommandCenterPage from './pages/CommandCenterPage';
import DatasetExplorerPage from './pages/DatasetExplorerPage';
import DefenseConfigPage from './pages/DefenseConfigPage';
import ExperimentManagerPage from './pages/ExperimentManagerPage';
import LiveMonitoringPage from './pages/LiveMonitoringPage';
import MlDetectionPage from './pages/MlDetectionPage';
import ModelPerformancePage from './pages/ModelPerformancePage';
import PromptInjectionPage from './pages/PromptInjectionPage';
import RobustnessEvalPage from './pages/RobustnessEvalPage';
import SecurityAlertsPage from './pages/SecurityAlertsPage';
import SettingsAuditPage from './pages/SettingsAuditPage';
import ThreatIntelPage from './pages/ThreatIntelPage';

export default function App() {
  return (
    <SentryProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<SocLayout />}>
            <Route path="/" element={<CommandCenterPage />} />
            <Route path="/monitoring" element={<LiveMonitoringPage />} />
            <Route path="/alerts" element={<SecurityAlertsPage />} />
            <Route path="/ml-engine" element={<MlDetectionPage />} />
            <Route path="/attack-graph" element={<AttackGraphPage />} />
            <Route path="/ai-investigator" element={<AiInvestigatorPage />} />
            <Route path="/threat-intel" element={<ThreatIntelPage />} />
            <Route path="/adversarial-lab" element={<AdversarialLabPage />} />
            <Route path="/prompt-injection" element={<PromptInjectionPage />} />
            <Route path="/robustness" element={<RobustnessEvalPage />} />
            <Route path="/defenses" element={<DefenseConfigPage />} />
            <Route path="/model-performance" element={<ModelPerformancePage />} />
            <Route path="/experiments" element={<ExperimentManagerPage />} />
            <Route path="/datasets" element={<DatasetExplorerPage />} />
            <Route path="/settings" element={<SettingsAuditPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </SentryProvider>
  );
}

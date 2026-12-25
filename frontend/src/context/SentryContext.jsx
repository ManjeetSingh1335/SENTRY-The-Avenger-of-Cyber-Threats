import { useCallback, useEffect, useState } from 'react';
import {
  checkBackendHealth,
  fetchCurrentUser,
  fetchSystemSummary,
  getAuthToken,
  loginWithCredentials,
  setAuthToken,
} from '../services/apiClient';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_DEFENSE_CONFIG,
  INITIAL_DEMO_ALERTS,
  INITIAL_DEMO_EXPERIMENTS,
} from '../utils/demoData';
import { SentryContext } from './sentryStore';

export function SentryProvider({ children }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [backendStatus, setBackendStatus] = useState({
    checked: false,
    connected: false,
    message: 'Checking backend...',
  });
  const [systemSummary, setSystemSummary] = useState(null);
  const [authUser, setAuthUser] = useState(null);
  const [alerts, setAlerts] = useState(INITIAL_DEMO_ALERTS);
  const [experiments, setExperiments] = useState(INITIAL_DEMO_EXPERIMENTS);
  const [defenseConfig, setDefenseConfig] = useState(INITIAL_DEFENSE_CONFIG);
  const [auditLogs, setAuditLogs] = useState(INITIAL_AUDIT_LOGS);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, tone = 'info') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const refreshSystemSummary = useCallback(async () => {
    try {
      const summary = await fetchSystemSummary();
      setSystemSummary(summary);
      return summary;
    } catch {
      return null;
    }
  }, []);

  const refreshBackendStatus = useCallback(async () => {
    const result = await checkBackendHealth();
    setBackendStatus({ checked: true, ...result });
    if (result.connected) {
      await refreshSystemSummary();
    }
    return result;
  }, [refreshSystemSummary]);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      const result = await checkBackendHealth();
      if (!active) return;
      setBackendStatus({ checked: true, ...result });

      if (result.connected) {
        try {
          const summary = await fetchSystemSummary();
          if (active) setSystemSummary(summary);
        } catch {
          // Summary optional when DB is empty/booting.
        }
        if (getAuthToken()) {
          try {
            const me = await fetchCurrentUser();
            if (active) setAuthUser(me);
          } catch {
            setAuthToken(null);
          }
        }
      }
    }
    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (email, password) => {
      const res = await loginWithCredentials(email, password);
      setAuthToken(res.access_token);
      setAuthUser(res.user);
      await refreshSystemSummary();
      notify(`Signed in as ${res.user.email} (${res.user.role}).`);
      return res.user;
    },
    [notify, refreshSystemSummary]
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setAuthUser(null);
    notify('Signed out of SENTRY session.');
  }, [notify]);

  const appendAuditLog = useCallback((action, target, outcome = 'Logged') => {
    const entry = {
      id: `AUD-${Date.now().toString().slice(-4)}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
      actor: 'soc-operator@sentry.local',
      action,
      target,
      outcome,
    };
    setAuditLogs((prev) => [entry, ...prev]);
  }, []);

  const updateAlertStatus = useCallback(
    (alertId, nextStatus) => {
      setAlerts((prev) =>
        prev.map((alert) =>
          alert.id === alertId ? { ...alert, status: nextStatus } : alert
        )
      );
      appendAuditLog('TRIAGE_ALERT', `${alertId} -> ${nextStatus}`);
      notify(`Alert ${alertId} marked as ${nextStatus}.`);
    },
    [appendAuditLog, notify]
  );

  const addDemoExperiment = useCallback(
    (experiment) => {
      setExperiments((prev) => [experiment, ...prev]);
      appendAuditLog('LOG_EXPERIMENT', experiment.name);
      notify(`Recorded experiment ${experiment.id}.`);
    },
    [appendAuditLog, notify]
  );

  const saveDefenseConfig = useCallback(
    (nextConfig) => {
      setDefenseConfig(nextConfig);
      appendAuditLog('SAVE_DEFENSE_CONFIG', 'Updated Guardrail Policy');
      notify('Defense configuration saved.');
    },
    [appendAuditLog, notify]
  );

  const value = {
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileNavOpen,
    setMobileNavOpen,
    backendStatus,
    refreshBackendStatus,
    systemSummary,
    refreshSystemSummary,
    authUser,
    login,
    logout,
    alerts,
    updateAlertStatus,
    experiments,
    addDemoExperiment,
    defenseConfig,
    saveDefenseConfig,
    auditLogs,
    appendAuditLog,
    toast,
    setToast,
    notify,
  };

  return (
    <SentryContext.Provider value={value}>{children}</SentryContext.Provider>
  );
}

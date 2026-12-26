import { Activity, AlertTriangle, CheckCircle2, Clock, Plus, ServerCrash } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../api/auth.api.js';
import { incidentsApi } from '../api/incidents.api.js';
import { runbooksApi } from '../api/runbooks.api.js';
import { servicesApi } from '../api/services.api.js';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { IncidentFormModal } from '../components/IncidentFormModal.jsx';
import { EmptyState, LoadingState } from '../components/LoadingState.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { SEVERITY_OPTIONS, STATUS_OPTIONS } from '../utils/constants.js';
import { formatMinutes, formatRelativeTime } from '../utils/formatters.js';

export function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [services, setServices] = useState([]);
  const [runbooks, setRunbooks] = useState([]);
  const [responders, setResponders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [statsData, svcData, rbData, respData] = await Promise.all([
        incidentsApi.getStats(),
        servicesApi.list(),
        runbooksApi.list(),
        authApi.listResponders(),
      ]);
      setStats(statsData);
      setServices(svcData);
      setRunbooks(rbData);
      setResponders(respData);
    } catch (err) {
      setError(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleCreateIncident = async (payload) => {
    await incidentsApi.create(payload);
    await loadDashboard();
  };

  if (isLoading) {
    return <LoadingState label="Loading operational overview..." />;
  }

  const impactedServices =
    (stats?.serviceHealth?.degraded || 0) + (stats?.serviceHealth?.outage || 0);
  const maxSevCount = Math.max(
    1,
    ...SEVERITY_OPTIONS.map((sev) => stats?.activeBySeverity?.[sev] || 0)
  );

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <h1>Operational Overview</h1>
          <p className="page-subtitle">
            Live incident pressure, service health, and resolution velocity.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setIsCreateOpen(true)}>
          <Plus size={16} />
          <span>Report Incident</span>
        </button>
      </header>

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      {stats && (
        <>
          <section className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">
                <AlertTriangle size={16} />
                <span>Active Incidents</span>
              </div>
              <div className="kpi-value">{stats.activeIncidents}</div>
              <div className="kpi-sub">
                {stats.activeBySeverity.P1} critical P1 active
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                <ServerCrash size={16} />
                <span>Impacted Services</span>
              </div>
              <div className="kpi-value">{impactedServices}</div>
              <div className="kpi-sub">
                {stats.serviceHealth.operational} operational
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                <Clock size={16} />
                <span>Avg Resolution Time</span>
              </div>
              <div className="kpi-value">{formatMinutes(stats.avgResolutionMinutes)}</div>
              <div className="kpi-sub">
                Across {stats.byStatus.resolved} resolved incident(s)
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                <CheckCircle2 size={16} />
                <span>Total Logged</span>
              </div>
              <div className="kpi-value">{stats.totalIncidents}</div>
              <div className="kpi-sub">{runbooks.length} runbooks ready</div>
            </div>
          </section>

          <section className="dashboard-grid">
            <div className="card">
              <div className="card-header">
                <h2>Active Severity Breakdown</h2>
              </div>
              <div className="severity-bars">
                {SEVERITY_OPTIONS.map((sev) => {
                  const count = stats.activeBySeverity[sev] || 0;
                  const width = Math.round((count / maxSevCount) * 100);
                  return (
                    <div key={sev} className="severity-row">
                      <StatusBadge value={sev} variant="severity" />
                      <div className="bar-track">
                        <div
                          className={`bar-fill bar-${sev}`}
                          style={{ width: `${count === 0 ? 0 : Math.max(8, width)}%` }}
                        />
                      </div>
                      <span className="bar-count">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h2>Lifecycle Distribution</h2>
              </div>
              <div className="status-summary-grid">
                {STATUS_OPTIONS.map((status) => (
                  <Link
                    key={status}
                    to={`/incidents?status=${status}`}
                    className="status-summary-item"
                  >
                    <StatusBadge value={status} variant="status" />
                    <span className="status-summary-count">{stats.byStatus[status] || 0}</span>
                  </Link>
                ))}
              </div>
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <h2>Recent Incidents</h2>
              <Link to="/incidents" className="text-link">
                View all incidents →
              </Link>
            </div>

            {stats.recentIncidents.length === 0 ? (
              <EmptyState
                icon={Activity}
                title="No incidents logged yet"
                description="Everything looks quiet. Create an incident to track investigation and remediation."
              />
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Key</th>
                      <th>Title</th>
                      <th>Service</th>
                      <th>Severity</th>
                      <th>Status</th>
                      <th>Opened</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.recentIncidents.map((incident) => (
                      <tr key={incident._id}>
                        <td className="mono-cell">
                          <Link to={`/incidents/${incident._id}`} className="row-link">
                            {incident.incidentKey}
                          </Link>
                        </td>
                        <td>
                          <Link to={`/incidents/${incident._id}`} className="row-title-link">
                            {incident.title}
                          </Link>
                        </td>
                        <td>{incident.serviceId?.name || '—'}</td>
                        <td>
                          <StatusBadge value={incident.severity} variant="severity" />
                        </td>
                        <td>
                          <StatusBadge value={incident.status} variant="status" />
                        </td>
                        <td className="muted-cell">{formatRelativeTime(incident.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <IncidentFormModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreateIncident}
        services={services}
        runbooks={runbooks}
        responders={responders}
      />
    </div>
  );
}

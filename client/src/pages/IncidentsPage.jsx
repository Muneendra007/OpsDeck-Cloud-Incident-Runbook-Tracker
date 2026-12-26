import { AlertTriangle, Plus, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authApi } from '../api/auth.api.js';
import { incidentsApi } from '../api/incidents.api.js';
import { runbooksApi } from '../api/runbooks.api.js';
import { servicesApi } from '../api/services.api.js';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { IncidentFormModal } from '../components/IncidentFormModal.jsx';
import { EmptyState, LoadingState } from '../components/LoadingState.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { SEVERITY_OPTIONS, STATUS_OPTIONS } from '../utils/constants.js';
import { formatRelativeTime } from '../utils/formatters.js';

export function IncidentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [services, setServices] = useState([]);
  const [runbooks, setRunbooks] = useState([]);
  const [responders, setResponders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const status = searchParams.get('status') || '';
  const severity = searchParams.get('severity') || '';
  const serviceId = searchParams.get('serviceId') || '';
  const search = searchParams.get('search') || '';
  const page = Number(searchParams.get('page') || 1);

  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    Promise.all([servicesApi.list(), runbooksApi.list(), authApi.listResponders()])
      .then(([svcData, rbData, respData]) => {
        setServices(svcData);
        setRunbooks(rbData);
        setResponders(respData);
      })
      .catch((err) => setError(err));
  }, []);

  const fetchIncidents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await incidentsApi.list({
        status,
        severity,
        serviceId,
        search,
        page,
        limit: 8,
      });
      setIncidents(response.data);
      setPagination(response.meta || { page: 1, totalPages: 1, total: response.data.length });
    } catch (err) {
      setError(err);
    } finally {
      setIsLoading(false);
    }
  }, [status, severity, serviceId, search, page]);

  useEffect(() => {
    fetchIncidents();
  }, [fetchIncidents]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key !== 'page') {
      next.set('page', '1');
    }
    setSearchParams(next);
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    updateFilter('search', searchInput.trim());
  };

  const handleCreate = async (payload) => {
    await incidentsApi.create(payload);
    await fetchIncidents();
  };

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <h1>Incidents</h1>
          <p className="page-subtitle">
            Track active outages, attach remediation runbooks, and enforce root-cause resolution.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
          <Plus size={16} />
          <span>New Incident</span>
        </button>
      </header>

      <div className="filter-bar card">
        <form className="search-form" onSubmit={handleSearchSubmit}>
          <Search size={16} className="search-icon" />
          <input
            id="incidents-search"
            name="search"
            aria-label="Search incidents"
            type="search"
            value={searchInput}
            onChange={(e) => {
              const nextValue = e.target.value;
              setSearchInput(nextValue);
              if (nextValue === '' && search !== '') {
                updateFilter('search', '');
              }
            }}
            placeholder="Search by key (INC-1001) or title..."
          />
          <button type="submit" className="btn btn-secondary btn-sm">
            Search
          </button>
        </form>

        <div className="filter-selects">
          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => updateFilter('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by severity"
            value={severity}
            onChange={(e) => updateFilter('severity', e.target.value)}
          >
            <option value="">All Severities</option>
            {SEVERITY_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by service"
            value={serviceId}
            onChange={(e) => updateFilter('serviceId', e.target.value)}
          >
            <option value="">All Services</option>
            {services.map((svc) => (
              <option key={svc._id} value={svc._id}>
                {svc.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      <div className="card">
        {isLoading ? (
          <LoadingState label="Fetching incidents..." />
        ) : incidents.length === 0 ? (
          <EmptyState
            icon={AlertTriangle}
            title="No matching incidents"
            description="Adjust your filters or report a new incident to begin tracking."
            action={
              (status || severity || serviceId || search) && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setSearchParams({})}
                >
                  Clear Filters
                </button>
              )
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Key</th>
                    <th>Title</th>
                    <th>Service</th>
                    <th>Severity</th>
                    <th>Status</th>
                    <th>Assignee</th>
                    <th>Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {incidents.map((incident) => (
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
                      <td>{incident.assigneeId?.name || 'Unassigned'}</td>
                      <td className="muted-cell">{formatRelativeTime(incident.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination-bar">
              <span className="muted-cell">
                Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </span>
              <div className="pagination-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pagination.page <= 1}
                  onClick={() => updateFilter('page', String(pagination.page - 1))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => updateFilter('page', String(pagination.page + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <IncidentFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreate}
        services={services}
        runbooks={runbooks}
        responders={responders}
      />
    </div>
  );
}

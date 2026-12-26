import { Edit3, Plus, Server, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { servicesApi } from '../api/services.api.js';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { EmptyState, LoadingState } from '../components/LoadingState.jsx';
import { ServiceFormModal } from '../components/ServiceFormModal.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { HEALTH_OPTIONS } from '../utils/constants.js';

export function ServicesPage() {
  const [services, setServices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);

  const loadServices = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await servicesApi.list();
      setServices(data);
    } catch (err) {
      setError(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const handleSave = async (payload) => {
    if (editingService) {
      await servicesApi.update(editingService._id, payload);
    } else {
      await servicesApi.create(payload);
    }
    await loadServices();
  };

  const handleQuickHealthChange = async (serviceId, healthStatus) => {
    setError(null);
    try {
      await servicesApi.update(serviceId, { healthStatus });
      await loadServices();
    } catch (err) {
      setError(err);
    }
  };

  const handleDelete = async (service) => {
    setError(null);
    if (!window.confirm(`Delete service "${service.name}"?`)) return;
    try {
      await servicesApi.remove(service._id);
      await loadServices();
    } catch (err) {
      setError(err);
    }
  };

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <h1>Monitored Services</h1>
          <p className="page-subtitle">
            Cloud services, ownership teams, live health state, and linked active incidents.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setEditingService(null);
            setModalOpen(true);
          }}
        >
          <Plus size={16} />
          <span>Add Service</span>
        </button>
      </header>

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      {isLoading ? (
        <LoadingState label="Loading service catalog..." />
      ) : services.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Server}
            title="No services registered"
            description="Register your cloud services so incidents and runbooks map cleanly to owners."
          />
        </div>
      ) : (
        <div className="cards-grid">
          {services.map((service) => (
            <article key={service._id} className="card service-card">
              <div className="service-card-top">
                <div>
                  <h3>{service.name}</h3>
                  <div className="mono-sub">{service.slug}</div>
                </div>
                <StatusBadge value={service.healthStatus} variant="health" />
              </div>

              <p className="service-desc">
                {service.description || 'No service description provided.'}
              </p>

              <div className="service-meta">
                <span>
                  Env: <strong>{service.environment}</strong>
                </span>
                <span>
                  Owner: <strong>{service.ownerTeam}</strong>
                </span>
                <span>
                  Active Incidents: <strong>{service.activeIncidentCount || 0}</strong>
                </span>
              </div>

              <div className="service-card-actions">
                <select
                  aria-label={`Health status for ${service.name}`}
                  value={service.healthStatus}
                  onChange={(e) => handleQuickHealthChange(service._id, e.target.value)}
                >
                  {HEALTH_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                <div className="action-row">
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => {
                      setEditingService(service);
                      setModalOpen(true);
                    }}
                    aria-label={`Edit ${service.name}`}
                  >
                    <Edit3 size={16} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => handleDelete(service)}
                    aria-label={`Delete ${service.name}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ServiceFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
        initialValues={editingService}
      />
    </div>
  );
}

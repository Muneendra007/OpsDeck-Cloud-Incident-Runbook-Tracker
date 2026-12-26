import { useEffect, useState } from 'react';
import { ENVIRONMENT_OPTIONS, HEALTH_OPTIONS } from '../utils/constants.js';
import { ErrorBanner } from './ErrorBanner.jsx';
import { Modal } from './Modal.jsx';

export function ServiceFormModal({ isOpen, onClose, onSubmit, initialValues = null }) {
  const [form, setForm] = useState({
    name: '',
    environment: 'production',
    ownerTeam: '',
    healthStatus: 'operational',
    description: '',
  });
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (initialValues) {
      setForm({
        name: initialValues.name || '',
        environment: initialValues.environment || 'production',
        ownerTeam: initialValues.ownerTeam || '',
        healthStatus: initialValues.healthStatus || 'operational',
        description: initialValues.description || '',
      });
    } else {
      setForm({
        name: '',
        environment: 'production',
        ownerTeam: '',
        healthStatus: 'operational',
        description: '',
      });
    }
  }, [isOpen, initialValues]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    if (form.name.trim().length < 2) {
      setError('Service name must be at least 2 characters.');
      return;
    }
    if (form.ownerTeam.trim().length < 2) {
      setError('Owner team is required.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        name: form.name.trim(),
        environment: form.environment,
        ownerTeam: form.ownerTeam.trim(),
        healthStatus: form.healthStatus,
        description: form.description.trim(),
      });
      onClose();
    } catch (err) {
      setError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialValues ? `Edit ${initialValues.name}` : 'Register Cloud Service'}
    >
      <form className="form-stack" onSubmit={handleSubmit}>
        <ErrorBanner error={error} onDismiss={() => setError(null)} />

        <div className="form-group">
          <label htmlFor="svc-name">Service Name *</label>
          <input
            id="svc-name"
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g., Payment API"
            required
          />
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label htmlFor="svc-env">Environment</label>
            <select
              id="svc-env"
              value={form.environment}
              onChange={(e) => setForm({ ...form, environment: e.target.value })}
            >
              {ENVIRONMENT_OPTIONS.map((env) => (
                <option key={env} value={env}>
                  {env}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="svc-health">Health Status</label>
            <select
              id="svc-health"
              value={form.healthStatus}
              onChange={(e) => setForm({ ...form, healthStatus: e.target.value })}
            >
              {HEALTH_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="svc-team">Owner Team *</label>
          <input
            id="svc-team"
            type="text"
            value={form.ownerTeam}
            onChange={(e) => setForm({ ...form, ownerTeam: e.target.value })}
            placeholder="e.g., Core Infrastructure"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="svc-desc">Description</label>
          <textarea
            id="svc-desc"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Primary responsibilities and critical dependencies..."
          />
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : initialValues ? 'Update Service' : 'Create Service'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

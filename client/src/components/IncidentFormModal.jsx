import { useEffect, useState } from 'react';
import { SEVERITY_OPTIONS } from '../utils/constants.js';
import { ErrorBanner } from './ErrorBanner.jsx';
import { Modal } from './Modal.jsx';

export function IncidentFormModal({
  isOpen,
  onClose,
  onSubmit,
  services,
  runbooks,
  responders,
  initialValues = null,
}) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    severity: 'P2',
    serviceId: '',
    runbookId: '',
    assigneeId: '',
  });
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (initialValues) {
      setForm({
        title: initialValues.title || '',
        description: initialValues.description || '',
        severity: initialValues.severity || 'P2',
        serviceId: initialValues.serviceId?._id || initialValues.serviceId || '',
        runbookId: initialValues.runbookId?._id || initialValues.runbookId || '',
        assigneeId: initialValues.assigneeId?._id || initialValues.assigneeId || '',
      });
    } else {
      setForm({
        title: '',
        description: '',
        severity: 'P2',
        serviceId: services[0]?._id || '',
        runbookId: '',
        assigneeId: '',
      });
    }
  }, [isOpen, initialValues, services]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    if (form.title.trim().length < 4) {
      setError('Incident title must be at least 4 characters.');
      return;
    }
    if (form.description.trim().length < 10) {
      setError('Description must be at least 10 characters.');
      return;
    }
    if (!form.serviceId) {
      setError('Please select an affected service.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        severity: form.severity,
        serviceId: form.serviceId,
        runbookId: form.runbookId || null,
        assigneeId: form.assigneeId || null,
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
      title={initialValues ? `Edit ${initialValues.incidentKey}` : 'Report New Incident'}
      size="lg"
    >
      <form className="form-stack" onSubmit={handleSubmit}>
        <ErrorBanner error={error} onDismiss={() => setError(null)} />

        <div className="form-group">
          <label htmlFor="inc-title">Title *</label>
          <input
            id="inc-title"
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g., Auth Gateway 502 spikes in us-east-1"
            required
          />
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label htmlFor="inc-severity">Severity *</label>
            <select
              id="inc-severity"
              value={form.severity}
              onChange={(e) => setForm({ ...form, severity: e.target.value })}
            >
              {SEVERITY_OPTIONS.map((sev) => (
                <option key={sev} value={sev}>
                  {sev}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="inc-service">Affected Service *</label>
            <select
              id="inc-service"
              value={form.serviceId}
              onChange={(e) => setForm({ ...form, serviceId: e.target.value })}
              required
            >
              <option value="">Select a service...</option>
              {services.map((svc) => (
                <option key={svc._id} value={svc._id}>
                  {svc.name} ({svc.environment})
                </option>
              ))}
            </select>
            {services.length === 0 && (
              <span className="muted-cell">
                No services registered yet — add one on the Services page first.
              </span>
            )}
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label htmlFor="inc-runbook">Linked Runbook</label>
            <select
              id="inc-runbook"
              value={form.runbookId}
              onChange={(e) => setForm({ ...form, runbookId: e.target.value })}
            >
              <option value="">None attached</option>
              {runbooks.map((rb) => (
                <option key={rb._id} value={rb._id}>
                  {rb.title} ({rb.severityTag})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="inc-assignee">Assignee</label>
            <select
              id="inc-assignee"
              value={form.assigneeId}
              onChange={(e) => setForm({ ...form, assigneeId: e.target.value })}
            >
              <option value="">Unassigned</option>
              {responders.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="inc-desc">Impact &amp; Description *</label>
          <textarea
            id="inc-desc"
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe customer impact, error rates, and initial observations..."
            required
          />
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : initialValues ? 'Save Changes' : 'Create Incident'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

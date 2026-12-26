import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { RUNBOOK_CATEGORY_OPTIONS, SEVERITY_OPTIONS } from '../utils/constants.js';
import { ErrorBanner } from './ErrorBanner.jsx';
import { Modal } from './Modal.jsx';

const emptyStep = () => ({ title: '', commandOrNote: '' });

export function RunbookFormModal({ isOpen, onClose, onSubmit, services, initialValues = null }) {
  const [form, setForm] = useState({
    title: '',
    category: 'database',
    severityTag: 'P2',
    serviceId: '',
    summary: '',
    steps: [emptyStep()],
  });
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (initialValues) {
      setForm({
        title: initialValues.title || '',
        category: initialValues.category || 'other',
        severityTag: initialValues.severityTag || 'P2',
        serviceId: initialValues.serviceId?._id || initialValues.serviceId || '',
        summary: initialValues.summary || '',
        steps:
          initialValues.steps?.length > 0
            ? initialValues.steps.map((s) => ({
                title: s.title || '',
                commandOrNote: s.commandOrNote || '',
              }))
            : [emptyStep()],
      });
    } else {
      setForm({
        title: '',
        category: 'database',
        severityTag: 'P2',
        serviceId: '',
        summary: '',
        steps: [emptyStep()],
      });
    }
  }, [isOpen, initialValues]);

  const updateStep = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      steps: prev.steps.map((step, i) => (i === index ? { ...step, [field]: value } : step)),
    }));
  };

  const addStep = () => {
    if (form.steps.length >= 20) return;
    setForm((prev) => ({ ...prev, steps: [...prev.steps, emptyStep()] }));
  };

  const removeStep = (index) => {
    if (form.steps.length <= 1) return;
    setForm((prev) => ({ ...prev, steps: prev.steps.filter((_, i) => i !== index) }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    if (form.title.trim().length < 3) {
      setError('Runbook title must be at least 3 characters.');
      return;
    }
    if (form.summary.trim().length < 5) {
      setError('Runbook summary must be at least 5 characters.');
      return;
    }
    const invalidStep = form.steps.find((s) => s.title.trim().length < 2);
    if (invalidStep) {
      setError('Every remediation step must have a title (at least 2 characters).');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        category: form.category,
        severityTag: form.severityTag,
        serviceId: form.serviceId || null,
        summary: form.summary.trim(),
        steps: form.steps.map((s, idx) => ({
          order: idx + 1,
          title: s.title.trim(),
          commandOrNote: s.commandOrNote.trim(),
        })),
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
      title={initialValues ? 'Edit Runbook' : 'Create Remediation Runbook'}
      size="lg"
    >
      <form className="form-stack" onSubmit={handleSubmit}>
        <ErrorBanner error={error} onDismiss={() => setError(null)} />

        <div className="form-group">
          <label htmlFor="rb-title">Runbook Title *</label>
          <input
            id="rb-title"
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g., Redis Cache Eviction Storm Mitigation"
            required
          />
        </div>

        <div className="form-grid-3">
          <div className="form-group">
            <label htmlFor="rb-cat">Category</label>
            <select
              id="rb-cat"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {RUNBOOK_CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="rb-sev">Severity Tag</label>
            <select
              id="rb-sev"
              value={form.severityTag}
              onChange={(e) => setForm({ ...form, severityTag: e.target.value })}
            >
              {SEVERITY_OPTIONS.map((sev) => (
                <option key={sev} value={sev}>
                  {sev}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="rb-svc">Primary Service</label>
            <select
              id="rb-svc"
              value={form.serviceId}
              onChange={(e) => setForm({ ...form, serviceId: e.target.value })}
            >
              <option value="">General / Any</option>
              {services.map((svc) => (
                <option key={svc._id} value={svc._id}>
                  {svc.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="rb-summary">Summary *</label>
          <textarea
            id="rb-summary"
            rows={2}
            value={form.summary}
            onChange={(e) => setForm({ ...form, summary: e.target.value })}
            placeholder="When to use this runbook and expected outcome..."
            required
          />
        </div>

        <div className="steps-editor">
          <div className="steps-editor-header">
            <label>Remediation Steps *</label>
            <button type="button" className="btn btn-secondary btn-sm" onClick={addStep}>
              <Plus size={14} />
              <span>Add Step</span>
            </button>
          </div>

          {form.steps.map((step, index) => (
            <div key={index} className="step-editor-row">
              <div className="step-number">{index + 1}</div>
              <div className="step-fields">
                <input
                  type="text"
                  aria-label={`Step ${index + 1} title`}
                  value={step.title}
                  onChange={(e) => updateStep(index, 'title', e.target.value)}
                  placeholder={`Step ${index + 1} action title`}
                  required
                />
                <input
                  type="text"
                  className="mono-input"
                  aria-label={`Step ${index + 1} command or note`}
                  value={step.commandOrNote}
                  onChange={(e) => updateStep(index, 'commandOrNote', e.target.value)}
                  placeholder="Optional CLI command, SQL query, or verification note"
                />
              </div>
              <button
                type="button"
                className="icon-btn danger"
                onClick={() => removeStep(index)}
                disabled={form.steps.length <= 1}
                aria-label={`Remove step ${index + 1}`}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : initialValues ? 'Update Runbook' : 'Save Runbook'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

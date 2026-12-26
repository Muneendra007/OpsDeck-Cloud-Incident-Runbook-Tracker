import { BookOpen, CheckCircle, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { runbooksApi } from '../api/runbooks.api.js';
import { servicesApi } from '../api/services.api.js';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { EmptyState, LoadingState } from '../components/LoadingState.jsx';
import { RunbookFormModal } from '../components/RunbookFormModal.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { RUNBOOK_CATEGORY_OPTIONS } from '../utils/constants.js';
import { formatDateTime } from '../utils/formatters.js';

export function RunbooksPage() {
  const [runbooks, setRunbooks] = useState([]);
  const [services, setServices] = useState([]);
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRunbook, setEditingRunbook] = useState(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [rbData, svcData] = await Promise.all([
        runbooksApi.list({ category, search: search.trim() }),
        servicesApi.list(),
      ]);
      setRunbooks(rbData);
      setServices(svcData);
    } catch (err) {
      setError(err);
    } finally {
      setIsLoading(false);
    }
  }, [category, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (payload) => {
    if (editingRunbook) {
      await runbooksApi.update(editingRunbook._id, payload);
    } else {
      await runbooksApi.create(payload);
    }
    await loadData();
  };

  const handleMarkVerified = async (runbookId) => {
    setError(null);
    try {
      await runbooksApi.update(runbookId, { markVerified: true });
      await loadData();
    } catch (err) {
      setError(err);
    }
  };

  const handleDelete = async (runbook) => {
    if (!window.confirm(`Delete runbook "${runbook.title}"?`)) return;
    setError(null);
    try {
      await runbooksApi.remove(runbook._id);
      await loadData();
    } catch (err) {
      setError(err);
    }
  };

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <h1>Runbook Library</h1>
          <p className="page-subtitle">
            Standardized remediation playbooks attached directly to live incidents.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setEditingRunbook(null);
            setModalOpen(true);
          }}
        >
          <Plus size={16} />
          <span>New Runbook</span>
        </button>
      </header>

      <div className="filter-bar card">
        <div className="search-form">
          <Search size={16} className="search-icon" />
          <input
            id="runbooks-search"
            name="search"
            aria-label="Filter runbooks"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter runbooks by title or summary..."
          />
        </div>
        <div className="filter-selects">
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All Categories</option>
            {RUNBOOK_CATEGORY_OPTIONS.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      {isLoading ? (
        <LoadingState label="Loading runbooks..." />
      ) : runbooks.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={BookOpen}
            title="No runbooks found"
            description="Create repeatable remediation playbooks for recurring alerts and outages."
          />
        </div>
      ) : (
        <div className="runbooks-stack">
          {runbooks.map((rb) => (
            <article key={rb._id} className="card runbook-card">
              <div className="runbook-card-header">
                <div>
                  <div className="detail-badges">
                    <StatusBadge value={rb.severityTag} variant="severity" />
                    <span className="tag-pill">{rb.category}</span>
                    {rb.serviceId && <span className="tag-pill">{rb.serviceId.name}</span>}
                  </div>
                  <h3>{rb.title}</h3>
                  <p className="service-desc">{rb.summary}</p>
                </div>

                <div className="action-row">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleMarkVerified(rb._id)}
                  >
                    <CheckCircle size={14} />
                    <span>Verify</span>
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => {
                      setEditingRunbook(rb);
                      setModalOpen(true);
                    }}
                    aria-label={`Edit ${rb.title}`}
                  >
                    <Edit3 size={16} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => handleDelete(rb)}
                    aria-label={`Delete ${rb.title}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <ol className="runbook-steps-preview">
                {rb.steps.map((step) => (
                  <li key={step.order}>
                    <strong>{step.title}</strong>
                    {step.commandOrNote && <code>{step.commandOrNote}</code>}
                  </li>
                ))}
              </ol>

              <div className="muted-cell">
                Last verified: {formatDateTime(rb.lastVerifiedAt)}
              </div>
            </article>
          ))}
        </div>
      )}

      <RunbookFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
        services={services}
        initialValues={editingRunbook}
      />
    </div>
  );
}

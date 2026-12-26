import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckSquare,
  Copy,
  Edit3,
  MessageSquarePlus,
  Square,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { authApi } from '../api/auth.api.js';
import { incidentsApi } from '../api/incidents.api.js';
import { runbooksApi } from '../api/runbooks.api.js';
import { servicesApi } from '../api/services.api.js';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { IncidentFormModal } from '../components/IncidentFormModal.jsx';
import { LoadingState } from '../components/LoadingState.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { STATUS_LABELS, VALID_TRANSITIONS } from '../utils/constants.js';
import { formatDateTime } from '../utils/formatters.js';

export function IncidentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [incident, setIncident] = useState(null);
  const [services, setServices] = useState([]);
  const [runbooks, setRunbooks] = useState([]);
  const [responders, setResponders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [resolveOpen, setResolveOpen] = useState(false);
  const [rootCauseInput, setRootCauseInput] = useState('');
  const [resolutionNotesInput, setResolutionNotesInput] = useState('');
  const [timelineNote, setTimelineNote] = useState('');
  const [isMutating, setIsMutating] = useState(false);

  const [checkedSteps, setCheckedSteps] = useState({});
  const [copiedOrder, setCopiedOrder] = useState(null);

  const loadDetail = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setResolveOpen(false);
    setCheckedSteps({});
    setCopiedOrder(null);
    setTimelineNote('');
    try {
      const [incData, svcData, rbData, respData] = await Promise.all([
        incidentsApi.getById(id),
        servicesApi.list(),
        runbooksApi.list(),
        authApi.listResponders(),
      ]);
      setIncident(incData);
      setRootCauseInput(incData.rootCause || '');
      setResolutionNotesInput(incData.resolutionNotes || '');
      setServices(svcData);
      setRunbooks(rbData);
      setResponders(respData);
    } catch (err) {
      setError(err);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleTransition = async (targetStatus) => {
    if (targetStatus === 'resolved') {
      setResolveOpen(true);
      return;
    }

    setError(null);
    setIsMutating(true);
    try {
      const updated = await incidentsApi.transitionStatus(id, { status: targetStatus });
      setIncident(updated);
      setResolveOpen(false);
    } catch (err) {
      setError(err);
    } finally {
      setIsMutating(false);
    }
  };

  const handleResolveSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    if (rootCauseInput.trim().length < 10) {
      setError('Root cause summary must be at least 10 characters before resolving.');
      return;
    }

    setIsMutating(true);
    try {
      const updated = await incidentsApi.transitionStatus(id, {
        status: 'resolved',
        rootCause: rootCauseInput.trim(),
        resolutionNotes: resolutionNotesInput.trim(),
      });
      setIncident(updated);
      setResolveOpen(false);
    } catch (err) {
      setError(err);
    } finally {
      setIsMutating(false);
    }
  };

  const handleAddNote = async (event) => {
    event.preventDefault();
    if (!timelineNote.trim()) return;
    setError(null);
    setIsMutating(true);
    try {
      const updated = await incidentsApi.addTimelineNote(id, timelineNote.trim());
      setIncident(updated);
      setTimelineNote('');
    } catch (err) {
      setError(err);
    } finally {
      setIsMutating(false);
    }
  };

  const handleUpdateIncident = async (payload) => {
    const updated = await incidentsApi.update(id, payload);
    setIncident(updated);
  };

  const handleAssignToMe = async () => {
    if (!user?.id) return;
    setError(null);
    setIsMutating(true);
    try {
      const updated = await incidentsApi.update(id, { assigneeId: user.id });
      setIncident(updated);
    } catch (err) {
      setError(err);
    } finally {
      setIsMutating(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete incident ${incident?.incidentKey}? This cannot be undone.`)) {
      return;
    }
    setIsMutating(true);
    try {
      await incidentsApi.remove(id);
      navigate('/incidents', { replace: true });
    } catch (err) {
      setError(err);
      setIsMutating(false);
    }
  };

  const toggleStep = (order) => {
    setCheckedSteps((prev) => ({ ...prev, [order]: !prev[order] }));
  };

  const copyCommand = async (order, command) => {
    try {
      await navigator.clipboard.writeText(command);
      setCopiedOrder(order);
      setTimeout(() => setCopiedOrder(null), 1500);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  if (isLoading) {
    return <LoadingState label="Loading incident details..." />;
  }

  if (!incident) {
    return (
      <div className="page-stack">
        <Link to="/incidents" className="text-link">
          <ArrowLeft size={16} /> Back to Incidents
        </Link>
        <ErrorBanner error={error || 'Incident not found'} />
      </div>
    );
  }

  const nextStatuses = VALID_TRANSITIONS[incident.status] || [];

  return (
    <div className="page-stack">
      <div className="breadcrumb-row">
        <Link to="/incidents" className="text-link">
          <ArrowLeft size={16} /> Back to Incidents
        </Link>
        <div className="action-row">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setIsEditOpen(true)}
          >
            <Edit3 size={14} />
            <span>Edit</span>
          </button>
          <button
            type="button"
            className="btn btn-danger-outline btn-sm"
            onClick={handleDelete}
            disabled={isMutating}
          >
            <Trash2 size={14} />
            <span>Delete</span>
          </button>
        </div>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      <section className="card detail-hero">
        <div className="detail-badges">
          <span className="mono-pill">{incident.incidentKey}</span>
          <StatusBadge value={incident.severity} variant="severity" />
          <StatusBadge value={incident.status} variant="status" />
        </div>
        <h1>{incident.title}</h1>
        <p className="detail-description">{incident.description}</p>

        <div className="meta-grid">
          <div>
            <span className="meta-label">Affected Service</span>
            <div className="meta-value">
              {incident.serviceId ? (
                <>
                  {incident.serviceId.name}{' '}
                  <StatusBadge value={incident.serviceId.healthStatus} variant="health" />
                </>
              ) : (
                '—'
              )}
            </div>
          </div>
          <div>
            <span className="meta-label">Assignee</span>
            <div className="meta-value">
              <span>{incident.assigneeId?.name || 'Unassigned'}</span>
              {user && (incident.assigneeId?._id || incident.assigneeId?.id) !== user.id && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleAssignToMe}
                  disabled={isMutating}
                >
                  Assign to Me
                </button>
              )}
            </div>
          </div>
          <div>
            <span className="meta-label">Reported By</span>
            <div className="meta-value">{incident.reportedBy?.name || '—'}</div>
          </div>
          <div>
            <span className="meta-label">Opened</span>
            <div className="meta-value">{formatDateTime(incident.createdAt)}</div>
          </div>
        </div>

        <div className="transition-bar">
          <span className="meta-label">Move Lifecycle Status:</span>
          <div className="transition-buttons">
            {nextStatuses.map((target) => (
              <button
                key={target}
                type="button"
                className={`btn btn-sm ${target === 'resolved' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => handleTransition(target)}
                disabled={isMutating}
              >
                Mark {STATUS_LABELS[target]}
              </button>
            ))}
          </div>
        </div>

        {resolveOpen && (
          <form className="resolve-box" onSubmit={handleResolveSubmit}>
            <h3>Resolution Gate — Root Cause Required</h3>
            <div className="form-group">
              <label htmlFor="root-cause">Root Cause Summary *</label>
              <textarea
                id="root-cause"
                rows={3}
                value={rootCauseInput}
                onChange={(e) => setRootCauseInput(e.target.value)}
                placeholder="Explain the verified underlying cause (minimum 10 characters)..."
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="resolution-notes">Remediation &amp; Follow-up Notes</label>
              <textarea
                id="resolution-notes"
                rows={2}
                value={resolutionNotesInput}
                onChange={(e) => setResolutionNotesInput(e.target.value)}
                placeholder="What fix resolved the issue and any preventive action items..."
              />
            </div>
            <div className="action-row">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setResolveOpen(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={isMutating}>
                Confirm Resolution
              </button>
            </div>
          </form>
        )}

        {(incident.rootCause || incident.resolutionNotes) && !resolveOpen && (
          <div className="postmortem-box">
            {incident.rootCause && (
              <div>
                <strong>Root Cause:</strong> {incident.rootCause}
              </div>
            )}
            {incident.resolutionNotes && (
              <div>
                <strong>Resolution Notes:</strong> {incident.resolutionNotes}
              </div>
            )}
            {incident.resolvedAt && (
              <div className="muted-cell">Resolved at {formatDateTime(incident.resolvedAt)}</div>
            )}
          </div>
        )}
      </section>

      <div className="detail-columns">
        <section className="card">
          <div className="card-header">
            <h2>
              <BookOpen size={17} /> Linked Remediation Runbook
            </h2>
          </div>

          {!incident.runbookId ? (
            <p className="muted-cell">
              No runbook attached yet. Click <strong>Edit</strong> above to link a remediation guide.
            </p>
          ) : (
            <div className="runbook-checklist">
              <div className="runbook-summary-head">
                <h3>{incident.runbookId.title}</h3>
                <p>{incident.runbookId.summary}</p>
              </div>
              <ol className="checklist-items">
                {incident.runbookId.steps.map((step) => {
                  const isDone = Boolean(checkedSteps[step.order]);
                  return (
                    <li key={step.order} className={`checklist-item ${isDone ? 'checked' : ''}`}>
                      <button
                        type="button"
                        className="check-toggle"
                        onClick={() => toggleStep(step.order)}
                        aria-label={`Toggle step ${step.order}`}
                      >
                        {isDone ? <CheckSquare size={18} /> : <Square size={18} />}
                      </button>
                      <div className="checklist-body">
                        <div className="checklist-title">
                          {step.order}. {step.title}
                        </div>
                        {step.commandOrNote && (
                          <div className="command-block">
                            <code>{step.commandOrNote}</code>
                            <button
                              type="button"
                              className="icon-btn"
                              onClick={() => copyCommand(step.order, step.commandOrNote)}
                              aria-label="Copy command"
                            >
                              {copiedOrder === step.order ? (
                                <Check size={14} />
                              ) : (
                                <Copy size={14} />
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-header">
            <h2>Incident Timeline</h2>
          </div>

          <form className="timeline-form" onSubmit={handleAddNote}>
            <input
              id="timeline-note"
              name="timelineNote"
              aria-label="Timeline note"
              type="text"
              value={timelineNote}
              onChange={(e) => setTimelineNote(e.target.value)}
              placeholder="Log an investigation finding or handoff note..."
              maxLength={600}
            />
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={isMutating || !timelineNote.trim()}
            >
              <MessageSquarePlus size={15} />
              <span>Post</span>
            </button>
          </form>

          <ul className="timeline-list">
            {[...incident.timeline].reverse().map((entry, idx) => (
              <li key={entry._id || idx} className="timeline-entry">
                <div className="timeline-dot" />
                <div className="timeline-content">
                  <div className="timeline-meta">
                    <strong>{entry.authorName}</strong>
                    <span className="timeline-action">{entry.action}</span>
                    <span className="muted-cell">{formatDateTime(entry.createdAt)}</span>
                  </div>
                  <p>{entry.message}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <IncidentFormModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        onSubmit={handleUpdateIncident}
        services={services}
        runbooks={runbooks}
        responders={responders}
        initialValues={incident}
      />
    </div>
  );
}

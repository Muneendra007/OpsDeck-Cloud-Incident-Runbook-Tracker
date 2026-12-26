import {
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
  VALID_INCIDENT_TRANSITIONS,
} from '../constants/domain.constants.js';
import { getNextSequence } from '../models/Counter.js';
import { Incident } from '../models/Incident.js';
import { Runbook } from '../models/Runbook.js';
import { Service } from '../models/Service.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex } from '../utils/regex.js';

function populateIncident(query) {
  return query
    .populate('serviceId', 'name slug environment healthStatus ownerTeam')
    .populate('runbookId', 'title category severityTag summary steps')
    .populate('assigneeId', 'name email role')
    .populate('reportedBy', 'name email role');
}

async function ensureReferencesExist({ serviceId, runbookId, assigneeId }) {
  const checks = [];

  if (serviceId) {
    checks.push(
      Service.exists({ _id: serviceId }).then((ok) => {
        if (!ok) throw new AppError(404, 'Selected service does not exist', 'SERVICE_NOT_FOUND');
      })
    );
  }
  if (runbookId) {
    checks.push(
      Runbook.exists({ _id: runbookId }).then((ok) => {
        if (!ok) throw new AppError(404, 'Selected runbook does not exist', 'RUNBOOK_NOT_FOUND');
      })
    );
  }
  if (assigneeId) {
    checks.push(
      User.exists({ _id: assigneeId }).then((ok) => {
        if (!ok) throw new AppError(404, 'Selected assignee does not exist', 'USER_NOT_FOUND');
      })
    );
  }

  await Promise.all(checks);
}

/**
 * Lists incidents with filtering, keyword search, and pagination.
 */
export async function listIncidents({ status, severity, serviceId, search, page, limit }) {
  const filter = {};
  if (status) filter.status = status;
  if (severity) filter.severity = severity;
  if (serviceId) filter.serviceId = serviceId;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ incidentKey: pattern }, { title: pattern }];
  }

  const total = await Incident.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = total > 0 ? Math.min(page, totalPages) : 1;
  const skip = (safePage - 1) * limit;

  const items = await populateIncident(
    Incident.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)
  ).lean();

  return {
    items,
    pagination: {
      page: safePage,
      limit,
      total,
      totalPages,
    },
  };
}

/**
 * Computes real-time operational metrics for the OpsDeck dashboard using
 * MongoDB aggregation pipelines.
 */
export async function getDashboardStats() {
  const [statusCounts, activeSeverityCounts, resolutionStats, serviceHealthCounts, recentIncidents] =
    await Promise.all([
      Incident.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Incident.aggregate([
        { $match: { status: { $ne: 'resolved' } } },
        { $group: { _id: '$severity', count: { $sum: 1 } } },
      ]),
      Incident.aggregate([
        { $match: { status: 'resolved', resolvedAt: { $ne: null } } },
        {
          $project: {
            durationMinutes: {
              $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 60000],
            },
          },
        },
        {
          $group: {
            _id: null,
            avgResolutionMinutes: { $avg: '$durationMinutes' },
            resolvedCount: { $sum: 1 },
          },
        },
      ]),
      Service.aggregate([{ $group: { _id: '$healthStatus', count: { $sum: 1 } } }]),
      populateIncident(Incident.find().sort({ createdAt: -1 }).limit(5)).lean(),
    ]);

  const byStatus = Object.fromEntries(INCIDENT_STATUSES.map((s) => [s, 0]));
  for (const row of statusCounts) {
    byStatus[row._id] = row.count;
  }

  const activeBySeverity = Object.fromEntries(INCIDENT_SEVERITIES.map((s) => [s, 0]));
  for (const row of activeSeverityCounts) {
    activeBySeverity[row._id] = row.count;
  }

  const serviceHealth = { operational: 0, degraded: 0, outage: 0 };
  for (const row of serviceHealthCounts) {
    serviceHealth[row._id] = row.count;
  }

  const resolutionSummary = resolutionStats[0] || {
    avgResolutionMinutes: null,
    resolvedCount: 0,
  };

  return {
    totalIncidents: Object.values(byStatus).reduce((sum, n) => sum + n, 0),
    activeIncidents: byStatus.open + byStatus.investigating + byStatus.mitigated,
    byStatus,
    activeBySeverity,
    avgResolutionMinutes:
      resolutionSummary.avgResolutionMinutes !== null
        ? Math.round(resolutionSummary.avgResolutionMinutes)
        : null,
    serviceHealth,
    recentIncidents,
  };
}

/**
 * Fetches a single incident with populated relations.
 */
export async function getIncidentById(id) {
  const incident = await populateIncident(Incident.findById(id)).lean();
  if (!incident) {
    throw new AppError(404, 'Incident not found', 'INCIDENT_NOT_FOUND');
  }
  return incident;
}

/**
 * Creates a new incident with an atomic sequential key and initial timeline entry.
 */
export async function createIncident(payload, user) {
  await ensureReferencesExist(payload);

  const seq = await getNextSequence('incident', 1000);
  const incidentKey = `INC-${seq}`;

  const incident = await Incident.create({
    ...payload,
    incidentKey,
    status: 'open',
    reportedBy: user.id,
    timeline: [
      {
        action: 'CREATED',
        message: `Incident ${incidentKey} opened with severity ${payload.severity}`,
        authorName: user.name,
        authorId: user.id,
      },
    ],
  });

  return getIncidentById(incident._id);
}

/**
 * Updates descriptive fields, assignment, or linked runbook of an incident.
 */
export async function updateIncident(id, payload, user) {
  const incident = await Incident.findById(id);
  if (!incident) {
    throw new AppError(404, 'Incident not found', 'INCIDENT_NOT_FOUND');
  }

  await ensureReferencesExist(payload);
  Object.assign(incident, payload);

  incident.timeline.push({
    action: 'UPDATED',
    message: 'Incident details updated',
    authorName: user.name,
    authorId: user.id,
  });

  await incident.save();
  return getIncidentById(incident._id);
}

/**
 * Transitions an incident along the allowed status state machine and enforces
 * a root-cause summary before resolving.
 */
export async function transitionIncidentStatus(id, { status, rootCause, resolutionNotes, note }, user) {
  const incident = await Incident.findById(id);
  if (!incident) {
    throw new AppError(404, 'Incident not found', 'INCIDENT_NOT_FOUND');
  }

  const allowedNext = VALID_INCIDENT_TRANSITIONS[incident.status] || [];
  if (!allowedNext.includes(status)) {
    throw new AppError(
      400,
      `Cannot transition incident from "${incident.status}" to "${status}"`,
      'INVALID_STATUS_TRANSITION',
      { currentStatus: incident.status, allowedNext }
    );
  }

  const effectiveRootCause =
    rootCause !== undefined ? rootCause.trim() : (incident.rootCause || '').trim();

  if (status === 'resolved' && effectiveRootCause.length < 10) {
    throw new AppError(
      400,
      'A root cause summary (at least 10 characters) is required before resolving an incident',
      'ROOT_CAUSE_REQUIRED'
    );
  }

  const previousStatus = incident.status;
  incident.status = status;

  if (rootCause !== undefined) {
    incident.rootCause = rootCause.trim();
  }
  if (resolutionNotes !== undefined) {
    incident.resolutionNotes = resolutionNotes.trim();
  }

  if (status === 'resolved') {
    incident.resolvedAt = new Date();
  } else if (previousStatus === 'resolved') {
    incident.resolvedAt = null;
  }

  const customNote = note ? ` — ${note}` : '';
  incident.timeline.push({
    action: 'STATUS_CHANGED',
    message: `Status changed from ${previousStatus} to ${status}${customNote}`,
    authorName: user.name,
    authorId: user.id,
  });

  await incident.save();
  return getIncidentById(incident._id);
}

/**
 * Appends a responder update to an incident's timeline.
 */
export async function addTimelineNote(id, message, user) {
  const incident = await Incident.findById(id);
  if (!incident) {
    throw new AppError(404, 'Incident not found', 'INCIDENT_NOT_FOUND');
  }

  incident.timeline.push({
    action: 'NOTE',
    message,
    authorName: user.name,
    authorId: user.id,
  });

  await incident.save();
  return getIncidentById(incident._id);
}

/**
 * Deletes an incident record.
 */
export async function deleteIncident(id) {
  const deleted = await Incident.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError(404, 'Incident not found', 'INCIDENT_NOT_FOUND');
  }
}

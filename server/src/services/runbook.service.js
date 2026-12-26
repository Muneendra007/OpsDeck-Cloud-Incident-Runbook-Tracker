import { Incident } from '../models/Incident.js';
import { Runbook } from '../models/Runbook.js';
import { Service } from '../models/Service.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex } from '../utils/regex.js';

function normalizeSteps(steps) {
  return steps.map((step, index) => ({
    order: index + 1,
    title: step.title,
    commandOrNote: step.commandOrNote || '',
  }));
}

async function ensureServiceExists(serviceId) {
  if (!serviceId) return;
  const exists = await Service.exists({ _id: serviceId });
  if (!exists) {
    throw new AppError(404, 'Referenced service does not exist', 'SERVICE_NOT_FOUND');
  }
}

/**
 * Lists runbooks filtered by category, severity, service, or search text.
 */
export async function listRunbooks({ category, severityTag, serviceId, search }) {
  const filter = {};
  if (category) filter.category = category;
  if (severityTag) filter.severityTag = severityTag;
  if (serviceId) filter.serviceId = serviceId;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: pattern }, { summary: pattern }];
  }

  return Runbook.find(filter)
    .populate('serviceId', 'name slug environment')
    .populate('createdBy', 'name email')
    .sort({ updatedAt: -1 })
    .lean();
}

/**
 * Retrieves a single runbook by ID.
 */
export async function getRunbookById(id) {
  const runbook = await Runbook.findById(id)
    .populate('serviceId', 'name slug environment')
    .populate('createdBy', 'name email')
    .lean();

  if (!runbook) {
    throw new AppError(404, 'Runbook not found', 'RUNBOOK_NOT_FOUND');
  }

  return runbook;
}

/**
 * Creates a reusable remediation runbook.
 */
export async function createRunbook(payload, userId) {
  await ensureServiceExists(payload.serviceId);

  const runbook = await Runbook.create({
    ...payload,
    steps: normalizeSteps(payload.steps),
    createdBy: userId,
  });

  return getRunbookById(runbook._id);
}

/**
 * Updates runbook metadata or ordered steps.
 */
export async function updateRunbook(id, payload) {
  const runbook = await Runbook.findById(id);
  if (!runbook) {
    throw new AppError(404, 'Runbook not found', 'RUNBOOK_NOT_FOUND');
  }

  if (payload.serviceId !== undefined) {
    await ensureServiceExists(payload.serviceId);
  }

  const { markVerified, steps, ...rest } = payload;
  Object.assign(runbook, rest);

  if (steps) {
    runbook.steps = normalizeSteps(steps);
  }
  if (markVerified) {
    runbook.lastVerifiedAt = new Date();
  }

  await runbook.save();
  return getRunbookById(runbook._id);
}

/**
 * Deletes a runbook and cleanly unlinks it from any associated incidents.
 */
export async function deleteRunbook(id) {
  const runbook = await Runbook.findById(id);
  if (!runbook) {
    throw new AppError(404, 'Runbook not found', 'RUNBOOK_NOT_FOUND');
  }

  await Promise.all([
    Incident.updateMany({ runbookId: id }, { $set: { runbookId: null } }),
    runbook.deleteOne(),
  ]);
}

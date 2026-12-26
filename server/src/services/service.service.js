import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex } from '../utils/regex.js';

function toSlug(name) {
  const slug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!slug) {
    throw new AppError(400, 'Service name must include alphanumeric characters', 'INVALID_SLUG');
  }
  return slug;
}

/**
 * Lists monitored cloud services along with active incident counts.
 */
export async function listServices({ environment, healthStatus, search }) {
  const filter = {};
  if (environment) filter.environment = environment;
  if (healthStatus) filter.healthStatus = healthStatus;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: pattern }, { ownerTeam: pattern }, { slug: pattern }];
  }

  const [services, activeCounts] = await Promise.all([
    Service.find(filter).sort({ name: 1 }).lean(),
    Incident.aggregate([
      { $match: { status: { $ne: 'resolved' } } },
      { $group: { _id: '$serviceId', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(activeCounts.map((row) => [row._id.toString(), row.count]));

  return services.map((service) => ({
    ...service,
    activeIncidentCount: countMap.get(service._id.toString()) || 0,
  }));
}

/**
 * Retrieves a single service by ID.
 */
export async function getServiceById(id) {
  const service = await Service.findById(id).lean();
  if (!service) {
    throw new AppError(404, 'Service not found', 'SERVICE_NOT_FOUND');
  }
  return service;
}

/**
 * Creates a new monitored service with a unique slug.
 */
export async function createService(payload, userId) {
  const slug = toSlug(payload.name);
  const existing = await Service.findOne({ slug });
  if (existing) {
    throw new AppError(409, `A service with slug "${slug}" already exists`, 'DUPLICATE_SERVICE');
  }

  const service = await Service.create({
    ...payload,
    slug,
    createdBy: userId,
  });

  return service.toJSON();
}

/**
 * Updates service fields and regenerates slug when the name changes.
 */
export async function updateService(id, payload) {
  const service = await Service.findById(id);
  if (!service) {
    throw new AppError(404, 'Service not found', 'SERVICE_NOT_FOUND');
  }

  if (payload.name && payload.name !== service.name) {
    const nextSlug = toSlug(payload.name);
    const conflict = await Service.findOne({ slug: nextSlug, _id: { $ne: id } });
    if (conflict) {
      throw new AppError(
        409,
        `Another service already uses slug "${nextSlug}"`,
        'DUPLICATE_SERVICE'
      );
    }
    service.slug = nextSlug;
  }

  Object.assign(service, payload);
  await service.save();
  return service.toJSON();
}

/**
 * Deletes a service only if no incidents reference it, preserving referential integrity.
 */
export async function deleteService(id) {
  const service = await Service.findById(id);
  if (!service) {
    throw new AppError(404, 'Service not found', 'SERVICE_NOT_FOUND');
  }

  const linkedIncident = await Incident.exists({ serviceId: id });
  if (linkedIncident) {
    throw new AppError(
      409,
      'Cannot delete service while incidents reference it. Reassign or remove linked incidents first.',
      'SERVICE_IN_USE'
    );
  }

  await service.deleteOne();
}

export const USER_ROLES = ['responder', 'admin'];

export const SERVICE_ENVIRONMENTS = ['production', 'staging', 'development'];
export const SERVICE_HEALTH_STATUSES = ['operational', 'degraded', 'outage'];

export const RUNBOOK_CATEGORIES = [
  'database',
  'networking',
  'compute',
  'auth',
  'deployment',
  'other',
];

export const INCIDENT_SEVERITIES = ['P1', 'P2', 'P3', 'P4'];
export const INCIDENT_STATUSES = ['open', 'investigating', 'mitigated', 'resolved'];

/**
 * Allowed lifecycle transitions for an incident.
 * Resolved incidents can only move back to "investigating" (re-opened),
 * preventing direct jumps to "open" or "mitigated" without investigation.
 */
export const VALID_INCIDENT_TRANSITIONS = {
  open: ['investigating', 'mitigated', 'resolved'],
  investigating: ['open', 'mitigated', 'resolved'],
  mitigated: ['investigating', 'resolved'],
  resolved: ['investigating'],
};

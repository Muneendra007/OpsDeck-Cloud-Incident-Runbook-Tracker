export const SEVERITY_OPTIONS = ['P1', 'P2', 'P3', 'P4'];
export const STATUS_OPTIONS = ['open', 'investigating', 'mitigated', 'resolved'];
export const ENVIRONMENT_OPTIONS = ['production', 'staging', 'development'];
export const HEALTH_OPTIONS = ['operational', 'degraded', 'outage'];
export const RUNBOOK_CATEGORY_OPTIONS = [
  'database',
  'networking',
  'compute',
  'auth',
  'deployment',
  'other',
];

export const VALID_TRANSITIONS = {
  open: ['investigating', 'mitigated', 'resolved'],
  investigating: ['open', 'mitigated', 'resolved'],
  mitigated: ['investigating', 'resolved'],
  resolved: ['investigating'],
};

export const STATUS_LABELS = {
  open: 'Open',
  investigating: 'Investigating',
  mitigated: 'Mitigated',
  resolved: 'Resolved',
  operational: 'Operational',
  degraded: 'Degraded',
  outage: 'Outage',
};

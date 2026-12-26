import { STATUS_LABELS } from '../utils/constants.js';

export function StatusBadge({ value, variant = 'status' }) {
  if (!value) return null;
  const label = STATUS_LABELS[value] || value;
  return <span className={`badge badge-${variant}-${value}`}>{label}</span>;
}

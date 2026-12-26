/**
 * Escapes special regular-expression characters in user-supplied search strings.
 */
export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

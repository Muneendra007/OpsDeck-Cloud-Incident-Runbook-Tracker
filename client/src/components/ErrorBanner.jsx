import { AlertCircle, X } from 'lucide-react';

export function ErrorBanner({ error, onDismiss }) {
  if (!error) return null;

  const message = typeof error === 'string' ? error : error.message;
  const details = typeof error === 'object' && Array.isArray(error.details) ? error.details : [];

  return (
    <div className="error-banner" role="alert">
      <AlertCircle size={18} className="error-banner-icon" />
      <div className="error-banner-content">
        <p className="error-banner-title">{message}</p>
        {details.length > 0 && (
          <ul className="error-banner-list">
            {details.map((item, idx) => (
              <li key={`${item.field}-${idx}`}>
                <strong>{item.field}:</strong> {item.message}
              </li>
            ))}
          </ul>
        )}
      </div>
      {onDismiss && (
        <button
          type="button"
          className="icon-btn"
          onClick={onDismiss}
          aria-label="Dismiss error"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}

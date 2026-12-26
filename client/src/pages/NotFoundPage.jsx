import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="fullscreen-center">
      <div className="card not-found-card">
        <h1>404</h1>
        <p>The requested OpsDeck view does not exist.</p>
        <Link to="/" className="btn btn-primary">
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
}

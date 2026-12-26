import { ShieldAlert, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function LoginPage() {
  const { isAuthenticated, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      if (mode === 'login') {
        await login({ email: form.email.trim(), password: form.password });
      } else {
        await register({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
        });
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await login({ email: 'alex@opsdeck.dev', password: 'DemoPass123!' });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="brand-mark lg">
            <ShieldAlert size={24} />
          </div>
          <h1>OpsDeck</h1>
          <p>Cloud Incident &amp; Runbook Command Center</p>
        </div>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError(null);
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError(null);
            }}
          >
            Create Account
          </button>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <ErrorBanner error={error} onDismiss={() => setError(null)} />

          {mode === 'register' && (
            <div className="form-group">
              <label htmlFor="auth-name">Full Name</label>
              <input
                id="auth-name"
                name="name"
                type="text"
                autoComplete="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Priya Nair"
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="auth-email">Work Email</label>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="responder@opsdeck.dev"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
              required
              minLength={mode === 'register' ? 8 : 1}
            />
          </div>

          <button type="submit" className="btn btn-primary full-width" disabled={isSubmitting}>
            {isSubmitting
              ? 'Authenticating...'
              : mode === 'login'
                ? 'Sign In to OpsDeck'
                : 'Register & Continue'}
          </button>
        </form>

        <div className="demo-box">
          <div className="demo-box-text">
            <strong>Quick Evaluation Demo</strong>
            <span>
              Seeded account: <code>alex@opsdeck.dev</code> / <code>DemoPass123!</code>
            </span>
          </div>
          <button
            type="button"
            className="btn btn-secondary full-width"
            onClick={handleDemoLogin}
            disabled={isSubmitting}
          >
            <Sparkles size={15} />
            <span>Sign In with Demo Account</span>
          </button>
        </div>
      </div>
    </div>
  );
}

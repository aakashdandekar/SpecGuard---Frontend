import { useEffect, useState } from 'react';
import SpecGuardLogo from '../components/SpecGuardLogo.jsx';
import { loginUser, registerUser } from '../api/specguardApi.js';

export default function AuthPage({ initialMode = 'login', onAuthSuccess, onGoHome }) {
  const [mode, setMode] = useState(initialMode === 'register' ? 'register' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setMode(initialMode === 'register' ? 'register' : 'login');
    setError('');
  }, [initialMode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user =
        mode === 'register'
          ? await registerUser({ name, email, password })
          : await loginUser({ email, password });
      onAuthSuccess?.(user);
    } catch (err) {
      setError(err?.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <header className="page-topbar">
        <a
          href="/"
          className="brand-link"
          onClick={(e) => {
            e.preventDefault();
            onGoHome();
          }}
        >
          <SpecGuardLogo size={24} />
          <span>SpecGuard</span>
        </a>
        <div className="page-topbar-actions">
          <button type="button" className="sg-btn-secondary sg-btn-sm" onClick={onGoHome}>
            Back to Home
          </button>
        </div>
      </header>

      <main className="auth-main">
        <div className="auth-card">
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Create account
            </button>
          </div>

          <div className="auth-head">
            <h1>{mode === 'register' ? 'Create your SpecGuard account' : 'Welcome back'}</h1>
            <p>
              {mode === 'register'
                ? 'Sign up to start repo-scoped PR reviews with SpecGuard AI.'
                : 'Sign in to continue reviewing pull requests with SpecGuard AI.'}
            </p>
          </div>

          {error && <div className="form-alert error">{error}</div>}

          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === 'register' && (
              <label className="field-group">
                <span className="field-label">Full name</span>
                <input
                  type="text"
                  required
                  maxLength={100}
                  className="field-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                />
              </label>
            )}

            <label className="field-group">
              <span className="field-label">Email address</span>
              <input
                type="email"
                required
                maxLength={100}
                className="field-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
              />
            </label>

            <label className="field-group">
              <span className="field-label">Password</span>
              <input
                type="password"
                required
                minLength={mode === 'register' ? 8 : 1}
                maxLength={72}
                className="field-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'At least 8 characters' : '••••••••'}
              />
            </label>

            <button type="submit" className="sg-btn-primary" disabled={submitting}>
              {submitting
                ? 'Please wait...'
                : mode === 'register'
                  ? 'Create account'
                  : 'Sign in'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

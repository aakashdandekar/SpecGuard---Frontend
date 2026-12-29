import { useEffect, useState } from 'react';
import SpecGuardLogo from '../components/SpecGuardLogo.jsx';
import {
  API_BASE_URL,
  deleteUserAccount,
  getChatQuotas,
  logoutUser,
  resetChatQuotas,
  updateUserProfile
} from '../api/specguardApi.js';
import { EFFORT_LEVELS } from '../chat/effortQuota.js';

function getInitials(user) {
  const src = user?.name || user?.email || 'U';
  return src
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function ProfilePage({
  user,
  onUserUpdated,
  onSignedOut,
  onGoHome,
  onOpenChat,
  onGoAuth
}) {
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' });

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteErr, setDeleteErr] = useState('');
  const [quotas, setQuotas] = useState(null);
  const [quotaMsg, setQuotaMsg] = useState('');

  useEffect(() => {
    setName(user?.name || '');
    setEmail(user?.email || '');
  }, [user]);

  useEffect(() => {
    if (!user) {
      setQuotas(null);
      return;
    }
    getChatQuotas()
      .then((q) => setQuotas(q))
      .catch(() => setQuotas(null));
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg({ type: '', text: '' });
    try {
      const updated = await updateUserProfile({ name, email });
      onUserUpdated?.(updated);
      setProfileMsg({ type: 'success', text: 'Profile updated.' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: err?.message || 'Failed to update profile.' });
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    setPwMsg({ type: '', text: '' });
    try {
      await updateUserProfile({
        current_password: currentPassword,
        new_password: newPassword
      });
      setCurrentPassword('');
      setNewPassword('');
      // FastAPI revokes current session cookie on password change
      onSignedOut?.();
    } catch (err) {
      setPwMsg({ type: 'error', text: err?.message || 'Failed to update password.' });
    }
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch {
      // ignore
    }
    onSignedOut?.();
  };

  const handleDeleteAccount = async () => {
    setDeleteErr('');
    try {
      await deleteUserAccount();
      onSignedOut?.();
    } catch (err) {
      setDeleteErr(err?.message || 'Failed to delete account.');
    }
  };

  const handleResetQuotas = async () => {
    setQuotaMsg('');
    try {
      const next = await resetChatQuotas();
      setQuotas(next);
      setQuotaMsg('Thinking effort quotas reset.');
    } catch (err) {
      setQuotaMsg(err?.message || 'Failed to reset quotas.');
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
            Home
          </button>
          <button type="button" className="sg-btn-primary sg-btn-sm" onClick={onOpenChat}>
            Try SpecGuard AI
          </button>
          {user && (
            <button type="button" className="sg-btn-secondary sg-btn-sm" onClick={handleLogout}>
              Sign out
            </button>
          )}
        </div>
      </header>

      {!user ? (
        <main className="auth-main">
          <div className="auth-card">
            <div className="auth-head">
              <h1>Sign in to view your profile</h1>
              <p>Manage your SpecGuard account details and password.</p>
            </div>
            <div className="page-topbar-actions">
              <button type="button" className="sg-btn-primary" onClick={() => onGoAuth('login')}>
                Sign in
              </button>
              <button type="button" className="sg-btn-secondary" onClick={() => onGoAuth('register')}>
                Create account
              </button>
            </div>
          </div>
        </main>
      ) : (
        <main className="profile-main">
          <section className="profile-hero-card">
            <div className="profile-identity">
              <div className="avatar-circle">{getInitials(user)}</div>
              <div>
                <h1>{user.name}</h1>
                <p>{user.email}</p>
              </div>
            </div>
            <span className="profile-badge">{API_BASE_URL}</span>
          </section>

          {quotas && (
            <section className="profile-card full" style={{ marginBottom: '20px' }}>
              <div className="profile-card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <h2 style={{ margin: 0 }}>Thinking Effort Quotas</h2>
                <button type="button" className="sg-btn-secondary sg-btn-sm" onClick={handleResetQuotas}>
                  Reset Quotas
                </button>
              </div>
              {quotaMsg && <div className="form-alert success">{quotaMsg}</div>}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px' }}>
                {EFFORT_LEVELS.map((lvl) => {
                  const q = quotas[lvl.id];
                  if (!q) return null;
                  return (
                    <div key={lvl.id} style={{ padding: '10px 12px', border: '1px solid var(--sg-border)', borderRadius: '8px' }}>
                      <div style={{ fontWeight: 600 }}>{lvl.label} Effort</div>
                      <div style={{ fontSize: '13px', color: 'var(--sg-text-secondary)' }}>
                        {q.remaining} / {q.limit} remaining
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <div className="profile-grid">
            <section className="profile-card">
              <h2>Account Details</h2>
              {profileMsg.text && <div className={`form-alert ${profileMsg.type}`}>{profileMsg.text}</div>}
              <form className="auth-form" onSubmit={handleSaveProfile}>
                <label className="field-group">
                  <span className="field-label">Full name</span>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    className="field-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <label className="field-group">
                  <span className="field-label">Email address</span>
                  <input
                    type="email"
                    required
                    maxLength={100}
                    className="field-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>
                <button type="submit" className="sg-btn-primary sg-btn-sm">
                  Save changes
                </button>
              </form>
            </section>

            <section className="profile-card">
              <h2>Change Password</h2>
              {pwMsg.text && <div className={`form-alert ${pwMsg.type}`}>{pwMsg.text}</div>}
              <form className="auth-form" onSubmit={handleSavePassword}>
                <label className="field-group">
                  <span className="field-label">Current password</span>
                  <input
                    type="password"
                    required
                    className="field-input"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                </label>
                <label className="field-group">
                  <span className="field-label">New password</span>
                  <input
                    type="password"
                    required
                    minLength={8}
                    maxLength={72}
                    className="field-input"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </label>
                <button type="submit" className="sg-btn-secondary sg-btn-sm">
                  Update password
                </button>
              </form>
            </section>

            <section className="profile-card full danger-card">
              <h2>Danger Zone</h2>
              {deleteErr && <div className="form-alert error">{deleteErr}</div>}
              <p className="profile-card-desc">
                Permanently delete your SpecGuard account and clear your active session.
              </p>
              {!confirmDelete ? (
                <button type="button" className="btn-danger" onClick={() => setConfirmDelete(true)}>
                  Delete account
                </button>
              ) : (
                <div className="page-topbar-actions">
                  <button type="button" className="btn-danger" onClick={handleDeleteAccount}>
                    Confirm delete
                  </button>
                  <button
                    type="button"
                    className="sg-btn-secondary sg-btn-sm"
                    onClick={() => setConfirmDelete(false)}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </section>
          </div>
        </main>
      )}
    </div>
  );
}

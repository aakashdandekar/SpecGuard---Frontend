import { useEffect, useState } from 'react';
import { Check, Copy, Download, GitPullRequest, ShieldCheck, Sparkles, X } from 'lucide-react';
import SpecGuardLogo from '../components/SpecGuardLogo.jsx';
import HeroCanvas from '../components/three/HeroCanvas.jsx';

function getInitials(user) {
  const src = user?.name || user?.email || 'U';
  return src
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function HomePage({ user, onGoHome, onOpenChat, onOpenAuth, onOpenProfile }) {
  const [extModalOpen, setExtModalOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    if (!extModalOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setExtModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [extModalOpen]);

  const handleInstallExtension = () => {
    setExtModalOpen(true);
  };

  const handleCopyExtensionsUrl = () => {
    navigator.clipboard?.writeText('chrome://extensions').catch(() => {});
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1500);
  };

  return (
    <div className="home-shell">
      <HeroCanvas className="home-space-canvas" />
      <header className="home-header">
        <div className="home-header-inner">
          <a
            href="/"
            className="brand-link"
            onClick={(e) => {
              e.preventDefault();
              onGoHome?.();
            }}
          >
            <SpecGuardLogo size={24} />
            <span>SpecGuard</span>
          </a>

          <nav className="home-nav" aria-label="Primary">
            <a href="#overview">Overview</a>
            <a href="#mission">Mission</a>
            <button type="button" className="home-nav-btn" onClick={handleInstallExtension}>
              Extension
            </button>
          </nav>

          <div className="header-actions">
            {user ? (
              <button type="button" className="profile-pill-btn" onClick={onOpenProfile}>
                <span className="avatar-circle sm">{getInitials(user)}</span>
                <span>{user.name}</span>
              </button>
            ) : (
              <button type="button" className="sg-btn-secondary sg-btn-sm" onClick={() => onOpenAuth('login')}>
                Sign in
              </button>
            )}
            <button type="button" className="sg-btn-primary sg-btn-sm" onClick={onOpenChat}>
              <span>Try SpecGuard AI</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="hero-section">
          <div className="home-container">
            <div className="hero-grid">
              <div>
                <div className="eyebrow-pill">
                  <span className="sg-status-dot" />
                  <span>Built for GitHub · Powered by Google DeepMind Gemma 4</span>
                </div>
                <h1 className="hero-title">
                  Smarter code reviews for your <span className="accent-blue">GitHub pull requests.</span>
                </h1>
                <p className="hero-subtitle">
                  SpecGuard connects with your GitHub workflow and uses Google DeepMind&apos;s Gemma 4 models to
                  review pull requests, surface bugs and breaking changes, and help teams merge with confidence.
                </p>
                <div className="hero-cta-row">
                  <button type="button" className="sg-btn-primary" onClick={onOpenChat}>
                    <span>Try SpecGuard AI</span>
                    <span aria-hidden="true">→</span>
                  </button>
                  {user ? (
                    <button type="button" className="sg-btn-secondary" onClick={onOpenProfile}>
                      Your Profile
                    </button>
                  ) : (
                    <button type="button" className="sg-btn-secondary" onClick={() => onOpenAuth('register')}>
                      Create Account
                    </button>
                  )}
                </div>
              </div>

              <div className="hero-planet-stage" aria-hidden="true" />
            </div>
          </div>
        </section>

        {/* Simple Guide Overview */}
        <section id="overview" className="home-section">
          <div className="home-container">
            <h2 className="section-title">Designed to fit your GitHub workflow.</h2>
            <p className="section-lead">
              No heavy setup to learn. SpecGuard pairs Google DeepMind Gemma 4 reasoning with your team&apos;s review
              standards.
            </p>

            <div className="guide-cards-grid">
              <article className="guide-card">
                <div className="guide-card-top">
                  <div className="guide-icon-box">
                    <GitPullRequest size={18} />
                  </div>
                </div>
                <h3>Works with GitHub</h3>
                <p>
                  Built to connect with your GitHub repositories and pull requests, reviewing incoming changes right
                  where your team collaborates.
                </p>
              </article>

              <article className="guide-card">
                <div className="guide-card-top">
                  <div className="guide-icon-box">
                    <Sparkles size={18} />
                  </div>
                </div>
                <h3>
                  Powered by Google DeepMind <span className="nowrap">Gemma 4</span>
                </h3>
                <p>
                  Uses Google DeepMind&apos;s Gemma 4 models to spot subtle logic bugs, breaking changes, and security
                  flaws across your diffs.
                </p>
              </article>

              <article className="guide-card">
                <div className="guide-card-top">
                  <div className="guide-icon-box">
                    <ShieldCheck size={18} />
                  </div>
                  <span className="guide-status-pill">Human-approved</span>
                </div>
                <h3>Your Rules, Your Approval</h3>
                <p>
                  Reviewers stay in complete control—inspecting findings, dismissing noise, and choosing which comments
                  get posted back to GitHub.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Mission */}
        <section id="mission" className="home-section">
          <div className="home-container">
            <div className="mission-inner">
              <div className="section-eyebrow">Our Mission</div>
              <h2 className="mission-quote">
                Helping developers ship reliable code with less review friction.
              </h2>
              <p className="mission-copy">
                Code review should bring clarity, not bottlenecks. By pairing human judgment with Google DeepMind
                Gemma 4, SpecGuard helps engineering teams catch real issues early and focus on building great
                software.
              </p>
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="home-section">
          <div className="home-container">
            <div className="cta-banner">
              <h2>Ready to try SpecGuard AI?</h2>
              <p>
                Open the SpecGuard AI workspace to test Gemma 4 with configurable Low, Medium, and High thinking
                effort.
              </p>
              <div className="hero-cta-row">
                <button type="button" className="sg-btn-primary" onClick={onOpenChat}>
                  <span>Try SpecGuard AI</span>
                  <span aria-hidden="true">→</span>
                </button>
                {!user && (
                  <button type="button" className="sg-btn-secondary" onClick={() => onOpenAuth('login')}>
                    Sign in
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <div className="home-container home-footer-inner">
          <span>SpecGuard · Built for GitHub · Powered by Google DeepMind Gemma 4</span>
          <div className="footer-links">
            <a href="#overview">Overview</a>
            <a href="#mission">Mission</a>
            <a
              href="/chat"
              onClick={(e) => {
                e.preventDefault();
                onOpenChat();
              }}
            >
              SpecGuard AI
            </a>
          </div>
        </div>
      </footer>

      {extModalOpen && (
        <div
          className="ext-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setExtModalOpen(false);
          }}
        >
          <div className="ext-modal-card" role="dialog" aria-modal="true" aria-labelledby="ext-modal-title">
            <div className="ext-modal-head">
              <div className="ext-modal-title-wrap">
                <h2 id="ext-modal-title">Install SpecGuard Extension</h2>
                <span className="ext-version-pill">v1.0.0</span>
              </div>
              <button
                type="button"
                className="ext-modal-close"
                aria-label="Close install dialog"
                onClick={() => setExtModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <p className="ext-modal-desc">
              Download the SpecGuard PR Reviewer extension package and load it in Chrome, Edge, or Brave:
            </p>

            <ol className="ext-steps-list">
              <li>
                Download and extract <code>specguard-extension.zip</code> to a folder.
              </li>
              <li>
                Open{' '}
                <span className="ext-inline-code-row">
                  <code>chrome://extensions</code>
                  <button type="button" className="ext-copy-btn" onClick={handleCopyExtensionsUrl}>
                    {copiedUrl ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedUrl ? 'Copied' : 'Copy'}</span>
                  </button>
                </span>{' '}
                and enable <strong>Developer mode</strong>.
              </li>
              <li>
                Click <strong>Load unpacked</strong> and select the <code>specguard-extension</code> folder.
              </li>
            </ol>

            <div className="ext-modal-actions">
              <button type="button" className="sg-btn-secondary sg-btn-sm" onClick={() => setExtModalOpen(false)}>
                Close
              </button>
              <a
                href="/specguard-extension.zip"
                download="specguard-extension.zip"
                className="sg-btn-primary sg-btn-sm"
              >
                <Download size={14} />
                <span>Download</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

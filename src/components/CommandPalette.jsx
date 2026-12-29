import { useEffect, useRef, useState } from 'react';

export default function CommandPalette({ open, onClose, onNavigate, user }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  if (!open) return null;

  const commands = [
    { label: 'Go to Home Page', hint: '/', action: () => onNavigate('/') },
    { label: 'Open SpecGuard AI Chat', hint: '/chat', action: () => onNavigate('/chat') },
    user
      ? { label: 'Open Profile', hint: '/profile', action: () => onNavigate('/profile') }
      : { label: 'Sign in / Create Account', hint: '/login', action: () => onNavigate('/login') }
  ];

  const filtered = commands.filter((c) =>
    c.label.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div
      className="sg-cmd-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sg-cmd-dialog" role="dialog" aria-label="SpecGuard Command Palette">
        <div className="sg-cmd-input-row">
          <span className="sg-cmd-prompt">❯</span>
          <input
            ref={inputRef}
            type="text"
            className="sg-cmd-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a page..."
          />
          <span className="sg-kbd">ESC</span>
        </div>
        <div className="sg-cmd-list">
          {filtered.map((c) => (
            <button
              key={c.label}
              type="button"
              className="sg-cmd-item"
              onClick={() => {
                onClose();
                c.action();
              }}
            >
              <span>{c.label}</span>
              <span className="sg-kbd">{c.hint}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

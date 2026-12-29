import { useEffect, useState } from 'react';
import HomePage from './pages/HomePage.jsx';
import ChatPage from './pages/ChatPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import CommandPalette from './components/CommandPalette.jsx';
import { getCurrentUser } from './api/specguardApi.js';

function readRoute() {
  const hash = window.location.hash;
  if (hash && hash.startsWith('#/')) {
    return hash.slice(1);
  }
  const path = window.location.pathname;
  if (['/chat', '/auth', '/login', '/register', '/profile'].includes(path)) {
    return path;
  }
  return '/';
}

export default function App() {
  const [route, setRoute] = useState(readRoute);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [user, setUser] = useState(null);

  const navigate = (target) => {
    const normalized = target.startsWith('/') ? target : `/${target}`;
    if (window.location.pathname !== normalized || window.location.hash) {
      window.history.pushState(null, '', normalized);
    }
    setRoute(normalized);
    window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    if (window.location.hash && window.location.hash.startsWith('#/')) {
      const normalized = window.location.hash.slice(1) || '/';
      window.history.replaceState(null, '', normalized);
      setRoute(normalized);
    }
  }, []);

  useEffect(() => {
    getCurrentUser()
      .then((u) => setUser(u))
      .catch(() => setUser(null));
  }, []);

  useEffect(() => {
    const onPopState = () => setRoute(readRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const renderPage = () => {
    if (route === '/chat') {
      return (
        <ChatPage
          user={user}
          onGoHome={() => navigate('/')}
          onOpenAuth={(mode = 'login') => navigate(mode === 'register' ? '/register' : '/login')}
          onOpenProfile={() => navigate('/profile')}
        />
      );
    }

    if (route === '/auth' || route === '/login' || route === '/register') {
      return (
        <AuthPage
          initialMode={route === '/register' ? 'register' : 'login'}
          onGoHome={() => navigate('/')}
          onAuthSuccess={(nextUser) => {
            setUser(nextUser);
            navigate('/chat');
          }}
        />
      );
    }

    if (route === '/profile') {
      return (
        <ProfilePage
          user={user}
          onUserUpdated={(nextUser) => setUser(nextUser)}
          onSignedOut={() => {
            setUser(null);
            navigate('/login');
          }}
          onGoHome={() => navigate('/')}
          onOpenChat={() => navigate('/chat')}
          onGoAuth={(mode = 'login') => navigate(mode === 'register' ? '/register' : '/login')}
        />
      );
    }

    return (
      <HomePage
        user={user}
        onGoHome={() => navigate('/')}
        onOpenChat={() => navigate('/chat')}
        onOpenAuth={(mode = 'login') => navigate(mode === 'register' ? '/register' : '/login')}
        onOpenProfile={() => navigate('/profile')}
      />
    );
  };

  return (
    <>
      {renderPage()}

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={navigate}
        user={user}
      />
    </>
  );
}

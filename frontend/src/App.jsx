import { useEffect, useState } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router';
import { api, isDemo } from './api.js';
import { startPresence } from './presence.js';
import Landing from './components/Landing.jsx';
import Shell from './components/Shell.jsx';

const HEARTBEAT_SECONDS = 20;

// Every open tab (welcome page or logged in) tells the server it is still here and gets the
// live counters back (accounts created, active now). A visitor counts as active for 45 seconds.
function useHeartbeat() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let visitorId = localStorage.getItem('visitor_id');
    if (!visitorId) {
      visitorId = crypto.randomUUID ? crypto.randomUUID().replaceAll('-', '') : String(Date.now()) + Math.random().toString(36).slice(2);
      localStorage.setItem('visitor_id', visitorId);
    }

    // Hosted demo: no PHP server, so count visitors through the shared presence channel.
    if (isDemo) {
      const accounts = () => JSON.parse(localStorage.getItem('demo_users') || '[]').length;
      return startPresence(visitorId, (active) => setStats({ accounts: accounts(), active }));
    }

    // Full version: heartbeat to PHP (backend/stats.php), which counts everyone in SQLite.
    const beat = () => {
      if (document.visibilityState === 'visible') {
        api.ping(visitorId).then(setStats).catch(() => {});
      }
    };

    beat();
    const timer = setInterval(beat, HEARTBEAT_SECONDS * 1000);
    document.addEventListener('visibilitychange', beat);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', beat);
    };
  }, []);

  return stats;
}

export default function App() {
  // undefined = still checking, null = logged out, object = logged in
  const [user, setUser] = useState(undefined);
  const stats = useHeartbeat();

  useEffect(() => {
    api.me().then(setUser).catch(() => setUser(null));
  }, []);

  async function handleLogout() {
    await api.logout();
    setUser(null);
  }

  if (user === undefined) {
    return <p className="center-message">Loading...</p>;
  }

  // HashRouter keeps the routes working on GitHub Pages (URLs look like /#/reports).
  return (
    <HashRouter>
      <Routes>
        <Route
          path="/login"
          element={user ? <Navigate to="/" /> : <Landing onLogin={setUser} stats={stats} />}
        />
        <Route
          path="/*"
          element={user ? <Shell user={user} onLogout={handleLogout} /> : <Navigate to="/login" />}
        />
      </Routes>
    </HashRouter>
  );
}

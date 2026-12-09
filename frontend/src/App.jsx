import { useEffect, useState } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router';
import { api } from './api.js';
import Landing from './components/Landing.jsx';
import Shell from './components/Shell.jsx';

const HEARTBEAT_SECONDS = 20;

// Every open tab sends a small "I'm still here" ping, and gets back the live counters
// (accounts created, active now). The server counts a visitor as active for 45 seconds.
function useHeartbeat() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let visitorId = localStorage.getItem('visitor_id');
    if (!visitorId) {
      visitorId = crypto.randomUUID ? crypto.randomUUID().replaceAll('-', '') : String(Date.now()) + Math.random().toString(36).slice(2);
      localStorage.setItem('visitor_id', visitorId);
    }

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

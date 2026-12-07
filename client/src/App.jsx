import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import Auth from "./components/Auth";
import EventForm from "./components/EventForm";
import AdminPanel from "./components/AdminPanel";
import "./App.css";

function normalizeUser(payload) {
  if (!payload) return null;
  const candidate = payload.user !== undefined ? payload.user : payload;
  return candidate && candidate.id ? candidate : null;
}

function App() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [events, setEvents] = useState([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const handleSessionExpired = useCallback(() => {
    setUser(null);
    setNotice("Your session ended. Please sign in again.");
  }, []);

  const loadEvents = useCallback(async () => {
    const data = await api("/api/events");
    setEvents(Array.isArray(data) ? data : data?.events || []);
  }, []);

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const [meData, eventsData] = await Promise.all([
          api("/api/auth/me").catch((err) => (err.status === 401 ? null : Promise.reject(err))),
          api("/api/events"),
        ]);
        if (!active) return;
        setUser(normalizeUser(meData));
        setEvents(Array.isArray(eventsData) ? eventsData : eventsData?.events || []);
      } catch (err) {
        if (active) setError(err.message || "Failed to load data.");
      } finally {
        if (active) setAuthChecked(true);
      }
    }

    init();
    return () => {
      active = false;
    };
  }, []);

  function handleAuthSuccess(authPayload) {
    setError("");
    setNotice("");
    setUser(normalizeUser(authPayload));
    loadEvents().catch(() => {});
  }

  async function handleLogout() {
    setError("");
    setNotice("");
    try {
      await api("/api/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
    }
  }

  function handleCreated(newEvent) {
    setError("");
    setEvents((prev) => [...prev, newEvent]);
  }

  async function handleDelete(eventId) {
    setError("");
    try {
      await api(`/api/events/${eventId}`, { method: "DELETE" });
      setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
    } catch (err) {
      if (err.status === 401) {
        handleSessionExpired();
        return;
      }
      setError(err.message || "Could not delete event.");
    }
  }

  function canDeleteEvent(ev) {
    if (!user) return false;
    return ev.ownerId === user.id || user.role === "admin";
  }

  return (
    <main className="app">
      <header>
        <h1>Campus Events</h1>
        {authChecked && user && (
          <div className="session-bar">
            <span>
              Signed in as <strong>{user.email}</strong> ({user.role})
            </span>
            <button type="button" onClick={handleLogout}>
              Log Out
            </button>
          </div>
        )}
      </header>

      {notice && <p className="notice">{notice}</p>}
      {error && <p className="error">{error}</p>}

      {!authChecked ? (
        <p>Checking session...</p>
      ) : !user ? (
        <Auth onAuthSuccess={handleAuthSuccess} />
      ) : (
        <EventForm onCreated={handleCreated} />
      )}

      <section className="events-section">
        <h2>Events</h2>
        {events.length === 0 ? (
          <p>No events yet.</p>
        ) : (
          <ul>
            {events.map((ev) => (
              <li key={ev.id}>
                <div>
                  <strong>{ev.title}</strong> — {ev.date} ({ev.place})
                </div>
                {canDeleteEvent(ev) && (
                  <button type="button" onClick={() => handleDelete(ev.id)}>
                    Delete
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {user?.role === "admin" && <AdminPanel onUnauthorized={handleSessionExpired} />}
    </main>
  );
}

export default App;

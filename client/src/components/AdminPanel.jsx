import { useEffect, useState } from "react";
import { api } from "../api";

export default function AdminPanel({ onUnauthorized }) {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    api("/api/admin/users")
      .then((data) => {
        if (!active) return;
        setUsers(Array.isArray(data) ? data : data?.users || []);
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 401 && onUnauthorized) {
          onUnauthorized();
          return;
        }
        setError(err.message || "Failed to load users.");
      });

    return () => {
      active = false;
    };
  }, [onUnauthorized]);

  return (
    <section className="admin-panel">
      <h2>Admin Users Summary</h2>
      {error && <p className="error">{error}</p>}
      <table>
        <thead>
          <tr>
            <th>Email</th>
            <th>Role</th>
            <th>Events</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id || u.email}>
              <td>{u.email}</td>
              <td>{u.role}</td>
              <td>{u.eventCount ?? 0}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

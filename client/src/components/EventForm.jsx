import { useState } from "react";
import { api } from "../api";

function EventForm({ onCreated }) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [place, setPlace] = useState("");
  const [errors, setErrors] = useState({});

  async function handleSubmit(event) {
    event.preventDefault();
    setErrors({});

    try {
      const created = await api("/api/events", {
        method: "POST",
        body: { title, date, place },
      });

      onCreated(created);
      setTitle("");
      setDate("");
      setPlace("");
    } catch (err) {
      if (err.details && typeof err.details === "object") {
        setErrors(err.details);
      } else {
        setErrors({ form: err.message || "Cannot reach the server." });
      }
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <h2>Add an event</h2>
      <label>
        Title
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      {errors.title && <p className="error">{errors.title}</p>}
      <label>
        Date
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      {errors.date && <p className="error">{errors.date}</p>}
      <label>
        Place
        <input value={place} onChange={(e) => setPlace(e.target.value)} />
      </label>
      {errors.place && <p className="error">{errors.place}</p>}
      {errors.form && <p className="error">{errors.form}</p>}
      <button type="submit">Add</button>
    </form>
  );
}

export default EventForm;
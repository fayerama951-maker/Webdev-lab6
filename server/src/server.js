import express from "express";
import bcrypt from "bcryptjs";
import session from "express-session";

const app = express();
const PORT = 3000;

const users = [
  {
    id: "u1",
    email: "admin@campus.edu",
    passwordHash: bcrypt.hashSync("admin123", 10),
    role: "admin"
  },
  {
    id: "u2",
    email: "student@campus.edu",
    passwordHash: bcrypt.hashSync("student123", 10),
    role: "student"
  }
];
let nextUserId = 3;

const events = [
  { id: "e1", title: "Hackathon Kick-off", date: "2026-12-04", place: "Main Hall", ownerId: "u1" },
  { id: "e2", title: "Football: CS vs EE", date: "2026-12-06", place: "Sports Field", ownerId: "u2" },
  { id: "e3", title: "Career Talk: Working Remotely", date: "2026-12-10", place: "Room B12", ownerId: "u1" }
];
let nextId = 4;

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    role: user.role
  };
}

function sendError(res, status, code, message, details) {
  const error = { code, message };
  if (details) {
    error.details = details;
  }
  return res.status(status).json({ error });
}

function validateEvent(body) {
  const errors = {};

  if (typeof body.title !== "string" || body.title.trim() === "") {
    errors.title = "A title is required.";
  }
  if (typeof body.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
    errors.date = "The date must look like 2026-12-31.";
  }
  if (typeof body.place !== "string" || body.place.trim() === "") {
    errors.place = "A place is required.";
  }

  return errors;
}

function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    return sendError(res, 401, "UNAUTHORIZED", "Please sign in first.");
  }

  const user = users.find((u) => u.id === req.session.userId);
  if (!user) {
    return sendError(res, 401, "UNAUTHORIZED", "Session user not found.");
  }

  req.user = user;
  next();
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return sendError(res, 403, "FORBIDDEN", "You are not allowed to do this.");
    }
    next();
  };
}

app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || "dev-secret-change-me",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax"
    }
  })
);

// ---- Routes ----
app.post("/api/auth/register", async (req, res, next) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || !email.trim() || typeof password !== "string" || password.length < 6) {
    return sendError(res, 422, "VALIDATION_ERROR", "Valid email and password (6+ chars) are required.");
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (users.some((u) => u.email === normalizedEmail)) {
    return sendError(res, 409, "CONFLICT", "An account with that email already exists.");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const newUser = {
    id: `u${nextUserId++}`,
    email: normalizedEmail,
    passwordHash,
    role: "student"
  };
  users.push(newUser);

  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.userId = newUser.id;
    return res.status(201).json(publicUser(newUser));
  });
});

app.post("/api/auth/login", async (req, res, next) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || typeof password !== "string") {
    return sendError(res, 401, "INVALID_CREDENTIALS", "Invalid email or password.");
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = users.find((u) => u.email === normalizedEmail);
  const passwordOk = user ? await bcrypt.compare(password, user.passwordHash) : false;

  if (!user || !passwordOk) {
    return sendError(res, 401, "INVALID_CREDENTIALS", "Invalid email or password.");
  }

  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.userId = user.id;
    return res.json(publicUser(user));
  });
});

app.get("/api/auth/me", (req, res) => {
  if (!req.session || !req.session.userId) {
    return res.json({ user: null });
  }
  const user = users.find((u) => u.id === req.session.userId);
  return res.json({ user: user ? publicUser(user) : null });
});

app.post("/api/auth/logout", (req, res, next) => {
  if (!req.session) {
    return res.status(204).end();
  }
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie("connect.sid");
    return res.status(204).end();
  });
});

app.get("/api/events", (req, res) => {
  res.json(events);
});

app.post("/api/events", requireAuth, (req, res) => {
  const body = req.body ?? {};
  const errors = validateEvent(body);

  if (Object.keys(errors).length > 0) {
    return sendError(res, 422, "VALIDATION_ERROR", "Please correct the event.", errors);
  }

  const event = {
    id: `e${nextId++}`,
    title: body.title.trim(),
    date: body.date,
    place: body.place.trim(),
    ownerId: req.user.id
  };
  events.push(event);

  return res.status(201).json(event);
});

app.delete("/api/events/:id", requireAuth, (req, res) => {
  const index = events.findIndex((event) => event.id === req.params.id);

  if (index === -1) {
    return sendError(res, 404, "NOT_FOUND", `No event with id "${req.params.id}".`);
  }

  const event = events[index];
  const isOwner = event.ownerId === req.user.id;
  const isAdmin = req.user.role === "admin";

  if (!isOwner && !isAdmin) {
    return sendError(res, 403, "FORBIDDEN", "You are not allowed to do this.");
  }

  events.splice(index, 1);
  return res.status(204).end();
});

app.get("/api/admin/users", requireAuth, requireRole("admin"), (req, res) => {
  const result = users.map((u) => ({
    ...publicUser(u),
    eventCount: events.filter((e) => e.ownerId === u.id).length
  }));
  return res.json(result);
});

app.listen(PORT, () => console.log(`Events API on http://localhost:${PORT}`));
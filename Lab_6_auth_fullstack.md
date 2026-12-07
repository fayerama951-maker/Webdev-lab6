# Web Development — DAUST Fall 2026

# Lab 6 — Authentication: Campus Events With Accounts

In Lab 5 anyone could add or delete any event. Now you add **accounts** to Campus Events: users register and log in, only logged-in users add events, and you can delete **only your own** events. An admin can delete any event and see every account. The backend gets sessions and bcrypt. The React app keeps its Vite proxy from Lab 5.

**How to work.** Write your answers to the **Questions** in `lab6/ANSWERS.md`.

| Concept | Exercise |
|---|---|
| Start from Lab 5, secrets in `.env` | 0 |
| Hashing passwords with bcrypt | 1 |
| Checking a password at login | 2 |
| Sessions and cookies | 3 |
| `requireAuth`, ownership, `requireRole` | 4 |
| React + cookies, through the proxy and without it | 5 |
| Logout, expired sessions, admin UI | 6 |
| JWT + refresh tokens | Final Challenge |

**The API after this lab.** The three Lab 5 routes stay; two of them get protected.

| Method | Endpoint | Who | Responses |
|---|---|---|---|
| `POST` | `/api/auth/register` | Anyone | `201`, `409`, `422` |
| `POST` | `/api/auth/login` | Anyone | `200`, `401` |
| `GET` | `/api/auth/me` | Logged in | `200`, `401` |
| `POST` | `/api/auth/logout` | Anyone | `204` |
| `GET` | `/api/events` | Anyone (unchanged) | `200` |
| `POST` | `/api/events` | Logged in | `201`, `401`, `422` |
| `DELETE` | `/api/events/:id` | The event's owner, or an admin | `204`, `401`, `403`, `404` |
| `GET` | `/api/admin/users` | Admins | `200`, `401`, `403` |

---

# Running `curl` in Your Terminal

You test the API with `curl` in **Linux / macOS**, **Git Bash**, **PowerShell**, or **Command Prompt** (`cmd`). The commands in this lab work in all of them, as long as you follow three rules:

| Rule | Why |
|---|---|
| **PowerShell: type `curl.exe`**, not `curl` | In Windows PowerShell, `curl` is a different command (`Invoke-WebRequest`) with other options. `curl.exe` is the real curl, built into Windows 10 and 11. Linux, macOS, Git Bash and `cmd` use plain `curl`. |
| **JSON bodies come from files**: `-d "@requests/fatou.json"` | Each shell treats quotes inside `'{"email":...}'` differently, and PowerShell and `cmd` break them. A file avoids quoting completely: `@` tells curl to read the body from that file. |
| **One command per line** | Line breaks continue with `\` in Bash, `` ` `` in PowerShell and `^` in `cmd`. One-line commands avoid the question. |

Run every `curl` command from the **`lab6/server`** folder, so that `requests/...` is found.

| In this lab | Linux / macOS / Git Bash / `cmd` | PowerShell |
|---|---|---|
| `curl -i http://localhost:3000/api/events` | type it as shown | `curl.exe -i http://localhost:3000/api/events` |

---

# Exercise 0 — Start From Lab 5

### Goal

A copy of your Lab 5 app, with users in memory, an owner on every event, and a secret kept out of Git.

---

## Part A — Copy the Project

Lab 5 stays as you handed it in. You work on a copy. From your `webdev-labs` repository, copy the folder:

| Linux / macOS / Git Bash | PowerShell | `cmd` |
|---|---|---|
| `cp -r lab5 lab6` | `Copy-Item -Recurse lab5 lab6` | `xcopy lab5 lab6 /E /I` |

Then, in every shell:

```bash
cd lab6/server
npm install express-session bcryptjs
```

Open `lab6/server/package.json` and change the `dev` script to:

```json
"dev": "node --env-file=.env --watch src/server.js"
```

| Package | Why |
|---|---|
| `express-session` | Remembers who is logged in, using a cookie. |
| `bcryptjs` | Hashes passwords. Plain JavaScript: nothing to compile on Windows. |

The new `dev` script adds `--env-file=.env`: Node loads that file into `process.env` before your code runs (Node 20.6+).

> If you did the Lab 5 stretch tasks, keep them. This lab doesn't touch them.

---

## Part B — The Secret

The session cookie is signed with a secret. Anyone who knows it can forge a login.

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Create `lab6/server/.env` and paste the value:

```text
SESSION_SECRET=paste-the-value-here
```

Add `.env` to `lab6/server/.gitignore`:

```text
node_modules/
.env
```

---

## Part C — Users, and an Owner for Every Event

In `lab6/server/src/server.js`, add the import at the top:

```js
import bcrypt from "bcryptjs";
```

Replace the `// ---- Data (in memory) ----` block (the `events` array and `nextId`) with:

```js
// ---- Data (in memory) ----
const users = [
  { id: "u1", email: "admin@events.dev", role: "admin",
    passwordHash: await bcrypt.hash("admin-pass-123", 12) }
];
let nextUserId = 2;

const events = [
  { id: "e1", title: "Hackathon Kick-off", date: "2026-12-04", place: "Main Hall", ownerId: "u1" },
  { id: "e2", title: "Football: CS vs EE", date: "2026-12-06", place: "Sports Field", ownerId: "u1" },
  { id: "e3", title: "Career Talk: Working Remotely", date: "2026-12-10", place: "Room B12", ownerId: "u1" }
];
let nextId = 4;
```

Under `sendError`, add:

```js
// Never send passwordHash to the client.
function publicUser(user) {
  return { id: user.id, email: user.email, role: user.role };
}
```

**Read it:**

* Each event now has an `ownerId`: the id of the user who created it. The admin owns the three starter events.
* `await` at the top level works because the project is an ES module (`type=module`): the admin's hash is ready before the server starts.
* `sendError`, `validateEvent`, and the three event routes from Lab 5 don't change yet.

Start the server, and in a second terminal start the client (`cd lab6/client && npm run dev`).

### Checkpoint

The server terminal shows `Events API on http://localhost:3000`, and `http://localhost:5173` shows the three events, as at the end of Lab 5.

---

## Part D — The Request Bodies

Create a folder `lab6/server/requests/` with these eight files. Each file holds **one line** of JSON: the body of a request you send later with `curl`.

| File | Content |
|---|---|
| `fatou.json` | `{"email":"fatou@events.dev","password":"fatou-pass-1"}` |
| `short-password.json` | `{"email":"awa@events.dev","password":"abc"}` |
| `fatou-wrong.json` | `{"email":"fatou@events.dev","password":"wrong-pass"}` |
| `nobody.json` | `{"email":"nobody@events.dev","password":"whatever"}` |
| `admin.json` | `{"email":"admin@events.dev","password":"admin-pass-123"}` |
| `admin-wrong.json` | `{"email":"admin@events.dev","password":"totally-wrong"}` |
| `event.json` | `{"title":"Movie Night","date":"2026-12-12","place":"Amphi A"}` |
| `fake-event.json` | `{"title":"Fake","date":"2026-12-13","place":"Amphi A","ownerId":"u1"}` |

Create them in VS Code, not with `echo`: `echo` has the same quoting problems as the shell.

Test that curl reads them. With the server running, from `lab6/server`:

```bash
curl -i -X POST http://localhost:3000/api/events -H "Content-Type: application/json" -d "@requests/event.json"
```

Expected: `201`, as in Lab 5. (PowerShell: `curl.exe`.)

---

# Exercise 1 — Register With a Hashed Password

### Goal

Store a hash, never the password.

---

## Part A — Look at a Hash First

Create `lab6/server/playground/hash.js`:

```js
import bcrypt from "bcryptjs";

const a = await bcrypt.hash("senegal2026", 12);
const b = await bcrypt.hash("senegal2026", 12);
console.log(a);
console.log(b);
console.log(await bcrypt.compare("senegal2026", a));
console.log(await bcrypt.compare("Senegal2026", a));
```

Run `node playground/hash.js`. Look at the two hashes: are `a` and `b` equal? What do the two `compare` lines print?

### Question 1

`a` and `b` differ, yet `compare` recognises the password in `a`. Where does `compare` find the salt?

---

## Part B — The Register Route

Add it under `// ---- Routes ----`, before the event routes:

```js
app.post("/api/auth/register", async (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || !email.includes("@")
      || typeof password !== "string" || password.length < 8) {
    return sendError(res, 422, "VALIDATION_ERROR",
      "A valid email and a password of 8+ characters are required.");
  }
  if (users.some((u) => u.email === email)) {
    return sendError(res, 409, "EMAIL_TAKEN", "This email is already registered.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = { id: `u${nextUserId++}`, email, passwordHash, role: "student" };
  users.push(user);
  res.status(201).json(publicUser(user));
});
```

### Checkpoint

```bash
curl -i -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" -d "@requests/fatou.json"
```

Expected: `201` and `{"id":"u2","email":"fatou@events.dev","role":"student"}`. Run it again: `409`. Replace `fatou.json` with `short-password.json`: `422`.

---

# Exercise 2 — Log In

### Goal

Check a password without ever storing it.

---

## Part A — Your Turn: `POST /api/auth/login`

Write the route. Requirements:

1. Read `email` and `password` from the body.
2. Find the user by email.
3. Check the password with `bcrypt.compare`.
4. Unknown email **or** wrong password → `401 INVALID_CREDENTIALS`, message `"Invalid email or password."`, the **same** answer in both cases.
5. Success → `200` with `publicUser(user)`.

### Checkpoint

```bash
curl -i -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "@requests/fatou.json"
```

Run it once with each file:

| `-d` | Expected |
|---|---|
| `"@requests/fatou.json"` | `200` + Fatou's public data |
| `"@requests/fatou-wrong.json"` | `401` |
| `"@requests/nobody.json"` | `401`, same body as above |

> As in Lab 5, `--watch` restarts the server each time you save, and the arrays start over. Register Fatou again before testing.

---

## Part B — Break It: Forget `await`

Remove `await` in front of `bcrypt.compare`. Save.

Log in with the admin's email and a wrong password:

```bash
curl -i -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "@requests/admin-wrong.json"
```

Note the status you get, then put `await` back.

### Question 2

Explain the result. What is the value you were testing, and why is it "truthy"?

### Question 3

Why must "unknown email" and "wrong password" give the same answer?

---

# Exercise 3 — Remember the User With a Session

### Goal

After login, the server gives the browser a cookie. The cookie identifies the user on every following request.

---

## Part A — Add the Session Middleware

Add the import at the top:

```js
import session from "express-session";
```

Add the middleware after `app.use(express.json())`:

```js
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: false, maxAge: 1000 * 60 * 60 }
}));
```

`secure: false` because `http://localhost` is not HTTPS. In production it must be `true`.

---

## Part B — Store the User at Login

In your login route, replace the success response with:

```js
  req.session.regenerate((err) => {      // a fresh session ID at each login
    if (err) return next(err);
    req.session.userId = user.id;
    res.json(publicUser(user));
  });
```

Add `next` to the handler's parameters: `async (req, res, next) =>`.

---

## Part C — `/me` and `/logout`

```js
function requireAuth(req, res, next) {
  const user = users.find((u) => u.id === req.session.userId);
  if (!user) return sendError(res, 401, "UNAUTHENTICATED", "Please log in.");
  req.user = user;
  next();
}

app.get("/api/auth/me", requireAuth, (req, res) => {
  res.json(publicUser(req.user));
});

app.post("/api/auth/logout", (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie("connect.sid");
    res.status(204).end();
  });
});
```

Put `requireAuth` **above** the routes, next to `validateEvent`: the event routes use it in the next exercise.

---

## Part D — Follow the Cookie

`-c jar` saves cookies into a file named `jar`; `-b jar` sends them back. Register Fatou again, then:

```bash
curl -i -c jar -b jar -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "@requests/fatou.json"
```

Find the `Set-Cookie` header in the response.

Now run these four commands, one at a time, and note what each returns:

```bash
curl -b jar http://localhost:3000/api/auth/me
curl http://localhost:3000/api/auth/me
curl -b jar -c jar -X POST http://localhost:3000/api/auth/logout
curl -b jar http://localhost:3000/api/auth/me
```

| Command | Expected |
|---|---|
| 1. `/me` **with** the cookie | `200` + Fatou's data |
| 2. `/me` **without** the cookie | `401` |
| 3. Logout | No output (`204`) |
| 4. `/me` with the jar, after logout | `401` |

### Question 4

List the attributes in the `Set-Cookie` header. For `HttpOnly` and `SameSite=Lax`, say which attack each one blocks.

### Question 5

Log in, then save `server.js` (any small change). Call `/me` again with the jar. What happens, and why? What would fix it in a real application?

---

# Exercise 4 — Protect the Events

### Goal

Anyone can **see** the events. Only logged-in users **add** one. Only the owner, or an admin, **deletes** one. Only admins list users.

---

## Part A — Adding an Event Needs a Login

Change the first line of the Lab 5 `POST` route, and add `ownerId` to the event it builds:

```js
app.post("/api/events", requireAuth, (req, res) => {
  // ... validation unchanged ...

  const event = {
    id: `e${nextId++}`,
    title: body.title.trim(),
    date: body.date,
    place: body.place.trim(),
    ownerId: req.user.id
  };
  // ... push and 201 unchanged ...
});
```

Leave `GET /api/events` as it is: the list stays public.

### Checkpoint

Create an event **without** a cookie:

```bash
curl -i -X POST http://localhost:3000/api/events -H "Content-Type: application/json" -d "@requests/event.json"
```

Expected: `401` and `"Please log in."`. Register and log Fatou in again with `-c jar` (Exercise 3, Part D), then send the same request with `-b jar` added: `201`, and the event has `"ownerId":"u2"`.

Now Fatou tries a trick. `fake-event.json` contains `"ownerId":"u1"`, to make the event look like the admin's:

```bash
curl -b jar -X POST http://localhost:3000/api/events -H "Content-Type: application/json" -d "@requests/fake-event.json"
```

Look at the `ownerId` of the event the server sends back.

### Question 6

Where does `ownerId` come from, and why must it **never** come from `req.body`? Which line of the route makes Fatou's trick fail?

---

## Part B — Your Turn: Protect `DELETE /api/events/:id`

Change the Lab 5 `DELETE` route. Requirements:

| Situation | Response |
|---|---|
| Not logged in | `401` |
| No event with this id | `404 NOT_FOUND` |
| The event belongs to someone else, and you are not an admin | `403 FORBIDDEN` |
| You own it, **or** you are an admin | `204`, the event is removed |

### Checkpoint

Logged in as Fatou: create an event and delete it (`204`). Delete `e1`, the admin's event (`403`). Delete `e99` (`404`). Without a cookie: `401`. For example:

```bash
curl -i -b jar -X DELETE http://localhost:3000/api/events/e1
```

---

## Part C — Your Turn: Admins Only

Write a middleware factory `requireRole(role)`: it answers `403 FORBIDDEN` when `req.user.role` is not `role`, and calls `next()` otherwise.

Then write `GET /api/admin/users`. It returns every user as `publicUser(u)` plus an `eventCount` field: how many events that user owns.

### Checkpoint

As Fatou:

```bash
curl -i -b jar http://localhost:3000/api/admin/users
```

Expected: `403`. Log in as the admin in a **second** jar named `admin`, then call the route with it:

```bash
curl -i -c admin -b admin -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "@requests/admin.json"
curl -i -b admin http://localhost:3000/api/admin/users
```

Expected: `200` and a list such as:

```json
[{"id":"u1","email":"admin@events.dev","role":"admin","eventCount":3},
 {"id":"u2","email":"fatou@events.dev","role":"student","eventCount":0}]
```

Then, as the admin, delete one of Fatou's events: `204`.

### Question 7

In which order must `requireAuth` and `requireRole("admin")` appear in the route, and what breaks if you swap them?

### Question 8

The `DELETE` route checks the **role** *and* the **ownership**. `GET /api/admin/users` checks only the role. Why can't `requireRole` alone protect `DELETE`?

---

# Exercise 5 — Connect React

### Goal

The React app from Lab 5 logs in with a cookie. Then you see why the Vite proxy made that easy, and what it takes without it.

---

## Part A — One Function for the New Requests

In `lab6/client`, create `src/api.js`:

```js
export async function api(path, { method = "GET", body } = {}) {
  const res = await fetch(path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });

  if (res.status === 204) return null;

  const data = await res.json();
  if (!res.ok) {
    const error = new Error(data.error?.message ?? "Request failed.");
    error.status = res.status;       // lets components react to 401
    throw error;
  }
  return data;
}
```

**Read it:** this is the Lab 5 pattern (`fetch`, check `res.ok`, read the server's `error.message`) written **once**. The path still has no host: `/api/...` goes to Vite, and the proxy forwards it to Express, as in Lab 5, Exercise 3. The new code in this lab calls `api(...)`. Your Lab 5 `fetch` calls in `EventForm` and `App` keep working unchanged.

Add to `src/index.css`:

```css
header { display: flex; justify-content: space-between; align-items: center; }
table { border-collapse: collapse; width: 100%; }
td, th { border: 1px solid #ccc; padding: 0.4rem; text-align: left; }
```

---

## Part B — The Login Form

`src/components/AuthForm.jsx`:

```jsx
import { useState } from "react";
import { api } from "../api.js";

function AuthForm({ onLogin }) {
  const [mode, setMode] = useState("login");   // "login" or "register"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    try {
      if (mode === "register") {
        await api("/api/auth/register", { method: "POST", body: { email, password } });
      }
      const user = await api("/api/auth/login", { method: "POST", body: { email, password } });
      onLogin(user);
    } catch (err) {
      setError(err.message);
    }
  }
```

```jsx
  return (
    <form onSubmit={handleSubmit}>
      <h2>{mode === "login" ? "Log in to add events" : "Create an account"}</h2>
      <label>
        Email
        <input type="email" autoComplete="email"
          value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label>
        Password
        <input type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      {error && <p className="error">{error}</p>}
      <button type="submit">{mode === "login" ? "Log in" : "Register"}</button>
      <button type="button" onClick={() => setMode(mode === "login" ? "register" : "login")}>
        {mode === "login" ? "No account? Register" : "Already registered? Log in"}
      </button>
    </form>
  );
}

export default AuthForm;
```

---

## Part C — `App`: Who Is Logged In?

Change `src/App.jsx` in four places. Everything else from Lab 5 (the list, `handleCreated`, `handleDelete`) stays.

**1.** The imports:

```jsx
import { api } from "./api.js";
import AuthForm from "./components/AuthForm.jsx";
```

**2.** Two more pieces of state, next to the Lab 5 ones:

```jsx
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
```

**3.** A second effect, after the one that loads the events:

```jsx
  useEffect(() => {                  // already logged in? ask the server
    api("/api/auth/me")
      .then((me) => setUser(me))
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);
```

**4.** Replace the `<EventForm onCreated={handleCreated} />` line with:

```jsx
      {user && <header><span>{user.email} ({user.role})</span></header>}
      {!checking && (user
        ? <EventForm onCreated={handleCreated} />
        : <AuthForm onLogin={setUser} />)}
```

**Read it:**

* Logged out, you see the list and the login form. Logged in, you see your email and the "Add an event" form.
* The page doesn't remember the user itself. On every load it **asks the server** (`/me`), and the server answers from the session cookie.
* `checking` hides both forms until `/me` answers, so a logged-in user doesn't see the login form flash on reload.

### Checkpoint

| Test | Expected |
|---|---|
| Open the page | The events and the login form |
| Register Fatou, in the form | Her email in the header, and the "Add an event" form |
| Add an event, then **reload** | Still logged in, and the event is still there |
| Delete `Hackathon Kick-off` | Red message: `You are not allowed to do this.` (or your own `403` message) |

The last row needs no new code: Lab 5's `handleDelete` already shows the server's `error.message`.

---

## Part D — See It: The Proxy Carries the Cookie

Open **DevTools → Application → Cookies → `http://localhost:5173`**. You see `connect.sid`, marked **HttpOnly**.

The cookie was set by Express, on port 3000, but the browser stored it for `localhost:5173`. Check that the browser sends it back: open the **Network** tab, add an event, click the `events` request, and find the `Cookie` header in the **request headers**.

**Why it works:** the browser only ever talks to `localhost:5173`. To the browser, the page and the API have the **same origin**, and `fetch` sends cookies to its own origin by default. Vite passes the `Cookie` header on to Express, and the `Set-Cookie` header back.

---

## Part E — Without the Proxy: The CORS Wall

Lecture 12 calls the API directly, on `http://localhost:3000`: a **cross-origin** request. You try it from the Console, logged in as Fatou on `http://localhost:5173`.

**1.** Run in the Console:

```js
await fetch("http://localhost:3000/api/auth/me").then((r) => r.status)
```

You should see `TypeError: Failed to fetch` and a red CORS message: `No 'Access-Control-Allow-Origin' header is present`. Express never said that `5173` may read its answers.

**2.** In `lab6/server`:

```bash
npm install cors
```

In `server.js`, import it and add it **before** `express.json()`:

```js
import cors from "cors";
```

```js
app.use(cors({ origin: "http://localhost:5173" }));
```

Saving restarts the server, which forgets every user and every session: **register Fatou again** in the page. Run the same Console line: now you get `401`. The answer is readable, but the cookie was not sent: cross-origin, `fetch` leaves cookies out by default.

**3.** Ask for the cookie:

```js
await fetch("http://localhost:3000/api/auth/me", { credentials: "include" }).then((r) => r.status)
```

A new CORS error: `The value of the 'Access-Control-Allow-Credentials' header in the response is '' which must be 'true'`. Change the server:

```js
app.use(cors({ origin: "http://localhost:5173", credentials: true }));
```

Register Fatou again, run the line again: `200`.

### Question 9

Why does the browser refuse `credentials: true` together with `origin: "*"`?

### Question 10

Without the proxy, you needed three things: `cors` with an exact origin, `credentials: true`, and `credentials: "include"`. Why did the app itself, in Parts A–D, need **none** of them?

---

# Exercise 6 — Finish the App

### Goal

Logout, an expired session, the right buttons for the right users, and an admin view. You write them.

---

## Part A — Your Turn: Logout

Add a **Log out** button to the `<header>` in `App`. It calls `POST /api/auth/logout`, then sets `user` to `null`.

### Checkpoint

After logout, reload the page: the login form stays. In **Application → Cookies**, `connect.sid` is gone.

---

## Part B — Your Turn: The Session Disappears

Log in as Fatou. Save `server.js` (any small change): the server restarts and forgets the session. Back in the page, add an event.

The form shows `Please log in.`, but the header still shows Fatou's email: the page believes she is logged in, the server does not.

Fix it: when `POST /api/events` answers `401`, `EventForm` calls a new prop `onUnauthorized`, and `App` sets `user` to `null`. Do the same in `handleDelete`.

### Checkpoint

Repeat the test: after the restart, adding an event brings back the login form.

---

## Part C — Your Turn: The Right Delete Buttons

Show **Delete** only on the events the user may delete: their own events, or every event for an admin. Logged out: no Delete button at all.

### Checkpoint

| Logged in as | Delete buttons |
|---|---|
| Nobody | None |
| Fatou | Only on the events she created |
| `admin@events.dev` | On every event |

---

## Part D — Your Turn: `AdminPanel`

Create `src/components/AdminPanel.jsx`. It loads `/api/admin/users` once and shows a table with the columns **Email**, **Role**, **Events**. Render it in `App` only when `user.role === "admin"`.

### Checkpoint

As `admin@events.dev`: the table lists every user with their event count. As Fatou: no table.

---

## Part E — Hiding Is Not Protecting

Log in as Fatou. In the browser Console, run:

```js
await fetch("/api/events/e1", { method: "DELETE" }).then((r) => r.status)
await fetch("/api/admin/users").then((r) => r.status)
```

### Question 11

What statuses do you get? Fatou has no Delete button on `e1` and no admin table. If you had forgotten the ownership check or `requireRole` on the server, would hiding those in React have protected anything? Explain.

---

# Final Challenge — Tokens Instead of Sessions

Copy `lab6/` to `lab6-challenge/`. Replace sessions with a **JWT access token + refresh token**. You design it.

Requirements:

- `npm install jsonwebtoken cookie-parser`. Remove `express-session`.
- Login returns `{ token }`: a JWT with `sub` and `role`, valid **15 minutes**, signed with `JWT_SECRET` from `.env`.
- Login also sets a `refreshToken` cookie: random (`crypto.randomBytes`), `httpOnly`, `path: "/api/auth"`, valid 7 days, stored in a server-side `Map`.
- `POST /api/auth/refresh`: a valid refresh token → a new access token **and** a new refresh token; the old one stops working. Otherwise `401`.
- Logout deletes the refresh token on the server and clears the cookie.
- `requireAuth` reads `Authorization: Bearer <token>`. `requireRole`, the ownership check, and the event routes do not change.
- React keeps the access token **in memory** (never `localStorage`). Every protected request goes through `api()`, which adds the `Authorization` header: move the `fetch` calls in `EventForm` and `handleDelete` to `api()`. On a `401`, `api()` calls `/refresh` once and retries. On start, `App` calls `/refresh` instead of `/me`.
- Keep the Vite proxy: the refresh cookie then travels same-origin, like the session cookie in Exercise 5.

Test: set `expiresIn: "20s"`, log in, wait 30 seconds, add an event. It must work without logging in again.

Write `lab6-challenge/README.md`: your design in 5–10 lines, and how you tested token expiry and logout.

---

# Deliverables

Commit and push to your `webdev-labs` repository:

```text
lab6/
├── ANSWERS.md          questions 1–11
├── server/
│   ├── .gitignore      node_modules/ and .env
│   ├── package.json
│   ├── playground/hash.js
│   ├── requests/       the eight JSON bodies
│   └── src/server.js   auth routes, protected event routes, admin route
└── client/             vite.config.js with the proxy, api.js, AuthForm, EventForm, AdminPanel
lab6-challenge/         the Final Challenge, with README.md
```

Do **not** commit `node_modules/`, `.env`, or the curl `jar` and `admin` files. Run `git status` before your first commit and check that none of them appears.

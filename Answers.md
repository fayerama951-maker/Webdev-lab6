# Lab 6 — Answers
 Question 1
`bcrypt.compare` gets the salt right from inside the hash string `a`. Each bcrypt hash includes the salt inside the text itself, and each call to `bcrypt.hash` makes a new random salt (which is why `a` and `b` look different). When `compare` runs, it pulls the salt out of `a`, hashes the password with that same salt, and checks if it matches.

 Question 2
Without `await`, `bcrypt.compare` returns a `Promise` instead of `true` or `false`. In JavaScript, any object—including a `Promise` is truthy, Because it is a `Promise` rather than the resolved boolean result, the `if` condition does not work properly and fails to reject the wrong password with `401`.

 Question 3
Returning the exact same `401` error (`"Invalid email or password."`) for both unknown emails and wrong passwords stops attackers from guessing valid emails. If the server gave a different message for unknown emails, someone could test email addresses to find out which ones exist.

 Question 4
The `Set-Cookie` header includes the cookie name and value (`connect.sid`), `Path=/`, `Expires` or `Max-Age`, `HttpOnly`, and `SameSite=Lax`.
- `HttpOnly`: Stops JavaScript in the page (`document.cookie`) from reading the cookie, which helps block XSS attacks from stealing it.
- `SameSite=Lax`: Stops the browser from sending the cookie on most cross-site requests, which helps block CSRF attacks.

 Question 5
After saving `server.js`, `--watch` restarts the server and clears all data in memory (users and sessions). Because the session is gone, `/api/auth/me` returns `401`. In a real app, you would save users in a database (like MySQL) and save sessions in a persistent store (like Redis or a database) instead of memory.

 Question 6
`ownerId` comes from the logged-in user on the server (`req.user.id`), never from `req.body`. If it came from `req.body`, any user could fake being someone else or assign events to the admin. Fatou's trick fails because the route sets `ownerId: req.user.id` directly when creating the event.

 Question 7
`requireAuth` must come before `requireRole("admin")`. `requireAuth` checks who is logged in and sets `req.user` first. If you swap them, `req.user` is `undefined` when `requireRole` runs, causing a `TypeError` crash instead of returning `401` for a logged-out user.

 Question 8
`requireRole` only checks a user's role, not who owns a specific event. For `DELETE`, a user can delete an event if they are an admin **or if they created that event (`event.ownerId === req.user.id`). Role middleware alone cannot check per-event ownership.

 Question 9
Browsers block `Access-Control-Allow-Credentials: true` with `Access-Control-Allow-Origin: *` because any website could send requests with the user's cookies and read the response. With cookies or credentials, the server must name the exact allowed origin.

 Question 10
In Parts A–D, the browser talks to `http://localhost:5173` for both the page and `/api/...`, and Vite's proxy forwards `/api` to port `3000`. Because the browser sees the **same origin**, it sends cookies automatically and does not treat the request as cross-origin, so you do not need CORS or `credentials: "include"`.

 Question 11
Both requests return `403`. Hiding a button or table in React only hides it on screen anyone can still send requests using `curl` or the browser Console. Real security must happen on the server with `requireAuth`, `requireRole`, and ownership checks.

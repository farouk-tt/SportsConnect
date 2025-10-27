// server.js
require("dotenv").config();

const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const path = require("path");

const authRoutes = require("./routes/auth");
const authRequired = require("./middleware/authRequired");
const db = require("./db"); // initializes DB, creates tables, etc.

const app = express();

// Security headers (Helmet)
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        "connect-src": ["'self'"],
      },
    },
  }),
);

// Body parsers so we can read form data and JSON
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Session handling
app.use(
  session({
    name: "sid",
    secret: process.env.SESSION_SECRET || "dev_secret_change_this",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true, // no JS access -> helps stop XSS from stealing session
      sameSite: "lax", // CSRF protection-ish
      secure: false, // set true ONLY behind HTTPS in prod
      maxAge: 1000 * 60 * 60 * 2, // 2 hours
    },
  }),
);

// So we can serve our static html files in /views if needed
app.use("/static", express.static(path.join(__dirname, "views")));

// Mount /auth routes
app.use("/auth", authRoutes);

// Dashboard (protected)
app.get("/dashboard", authRequired, (req, res) => {
  const username = req.session.username || "Unknown";

  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Dashboard</title>
      </head>
      <body>
        <h1>Dashboard</h1>
        <p>Welcome, ${username.replace(/</g, "&lt;")} 👋</p>

        <form action="/auth/logout" method="POST">
          <button type="submit">Log out</button>
        </form>

        <hr/>
        <h2>Next Step</h2>
        <ul>
          <li>Only logged-in users can see this page (authRequired middleware)</li>
          <li>Rate limiting & bcrypt already active on login/register</li>
          <li>Sessions are stored server-side, not in localStorage</li>
        </ul>
      </body>
    </html>
  `);
});

// Root redirect logic
app.get("/", (req, res) => {
  if (req.session && req.session.userId) {
    return res.redirect("/dashboard");
  }
  return res.redirect("/auth/login");
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`server listening on http://localhost:${PORT}`);
});

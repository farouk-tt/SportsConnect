console.log(">>> I AM RUNNING THIS server.js <<<");

require("dotenv").config();

const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const path = require("path");
const fs = require("fs");

const authRoutes = require("./routes/auth");
const authRequired = require("./middleware/authRequired");
const db = require("./db");

const app = express();
app.use(express.static(path.join(__dirname, "public")));

// debug runtime info
const publicPath = path.join(__dirname, "public");
console.log("STATIC FILES DIRECTORY:", publicPath);

if (fs.existsSync(publicPath)) {
  console.log("FILES IN PUBLIC AT RUNTIME:", fs.readdirSync(publicPath));
} else {
  console.log("PUBLIC FOLDER DOES NOT EXIST AT RUNTIME");
}

console.log("PROCESS.CWD:", process.cwd());

// security headers
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        "default-src": ["'self'"],
        "connect-src": ["'self'"],
        "style-src": ["'self'", "'unsafe-inline'"],
      },
    },
  })
);

// serve static files from /public
app.use(express.static(path.join(__dirname, "public")));

// parse bodies
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// sessions
app.use(
  session({
    name: "sid",
    secret: process.env.SESSION_SECRET || "dev_secret_change_this",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      maxAge: 1000 * 60 * 60 * 2,
    },
  })
);

// auth routes
app.use("/auth", authRoutes);

// dashboard (protected)
app.get("/dashboard", authRequired, (req, res) => {
  const username = req.session.username || "Unknown";

  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Dashboard</title>
        <link rel="stylesheet" href="/style.css" />
      </head>
      <body>
        <h1>Dashboard</h1>
        <p>Welcome, ${username.replace(/</g, "&lt;")} 👋</p>

        <form action="/auth/logout" method="POST">
          <button type="submit">Log out</button>
        </form>
      </body>
    </html>
  `);
});

// root redirect
app.get("/", (req, res) => {
  if (req.session && req.session.userId) {
    return res.redirect("/dashboard");
  }
  return res.redirect("/auth/login");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`server listening on http://localhost:${PORT}`);
});

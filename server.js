require("dotenv").config();

const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const path = require("path");
const fs = require("fs");

const authRoutes = require("./routes/auth");
const profileRoutes = require("./profile");
const authRequired = require("./middleware/authRequired");
const activityRoutes = require("./activities");
const db = require("./db");

const app = express();

// static files
app.use(express.static(path.join(__dirname, "public")));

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
console.debug("helmet loaded");

// parse bodies
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// session middleware
app.use(
  session({
    name: "sid",
    secret: process.env.SESSION_SECRET || "nb845guh95892y9q-de8whu",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: false, // change to true when not localhost
      maxAge: 1000 * 60 * 60 * 2,
    },
  })
);

// routes
app.use("/auth", authRoutes);
console.debug("/auth route loaded");
app.use(profileRoutes);
console.debug("/profile route loaded");
app.use(activityRoutes);
console.debug("/activities route loaded");

// dashboard (protected)
app.get("/dashboard", authRequired, (req, res) => {
  const username = req.session.username || "Unknown";

  // replace the whole res.send(`...`) block with
  res.sendFile(path.join(__dirname, 'views', 'dashboard.html'));

  console.log("dashboard loaded");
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
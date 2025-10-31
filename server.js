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
const inviteRoutes = require("./invites");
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
app.use(profileRoutes);
app.use(activityRoutes);
app.use(inviteRoutes);

// dashboard (protected)
app.get("/dashboard", authRequired, (req, res) => {
  const username = req.session.username || "Unknown";
  
  // Read the dashboard.html template
  const templatePath = path.join(__dirname, "views", "dashboard.html");
  let template = fs.readFileSync(templatePath, "utf8");
  
  // Replace the placeholder with the actual username
  template = template.replace(
    '<span id="username"></span>',
    `<span id="username">${username.replace(/</g, "&lt;")}</span>`
  );
  
  res.send(template);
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
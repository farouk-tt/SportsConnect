
const express = require("express");
const bcrypt = require("bcrypt");
const { body, validationResult } = require("express-validator");
const rateLimit = require("express-rate-limit");
const path = require("path");
const db = require("../db");

const router = express.Router();

// path to views directory
const viewsPath = path.join(__dirname, "..", "views");

// rate limit for brute force protection
const authLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 attempts/min/IP
  message: "Too many requests, please try again later.",
});

// GET /auth/login  -> serve login form
router.get("/login", (req, res) => {
  res.sendFile("login.html", { root: viewsPath });
});

// GET /auth/register -> serve register form
router.get("/register", (req, res) => {
  res.sendFile("register.html", { root: viewsPath });
});

// POST /auth/register -> create user
router.post(
  "/register",
  authLimiter,
  body("username").trim().isLength({ min: 3, max: 20 }).withMessage("Username must be 3-20 characters.").escape(),
  body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 characters long."),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).send(
        `<h1>Registration Error</h1>
          <pre>${JSON.stringify(errors.array(), null, 2)}</pre>
          <a href="/auth/register">Back</a>`,
      );
    }

    const { username, password } = req.body;

    try {
      // hash password
      const password_hash = await bcrypt.hash(password, 12);

      // insert into DB
      db.run(
        "INSERT INTO users (username, password_hash) VALUES (?, ?)",
        [username, password_hash],
        function (err) {
          if (err) {
            if (err.message.includes("UNIQUE")) {
              return res.status(400).send(
                `<h1>Registration Error</h1>
                  <p>Username already taken.</p>
                  <a href="/auth/register">Back</a>`,
              );
            }
            console.error("DB insert error:", err);
            return res.status(500).send("Server error.");
          }

          // create session after register
          req.session.userId = this.lastID;
          req.session.username = username;

          return res.redirect("/dashboard");
        },
      );
    } catch (e) {
      console.error("Register error:", e);
      return res.status(500).send("Server error.");
    }
  },
);

// POST /auth/login -> login existing user
router.post(
  "/login",
  authLimiter,
  body("username").trim().escape(),
  body("password").isLength({ min: 1 }).withMessage("Password required."),
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).send(
        `<h1>Login Error</h1>
          <pre>${JSON.stringify(errors.array(), null, 2)}</pre>
          <a href="/auth/login">Back</a>`,
      );
    }

    const { username, password } = req.body;

    db.get(
      "SELECT id, password_hash FROM users WHERE username = ?",
      [username],
      async (err, row) => {
        if (err) {
          console.error("DB lookup error:", err);
          return res.status(500).send("Server error.");
        }

        if (!row) {
          return res.status(401).send(
            `<!DOCTYPE html>
            <link rel="stylesheet" href="/style.css" />
              <h1>Unauthorized</h1>
              <p>Invalid username or password.</p>
              <a href="/auth/login">Back</a>`,
          );
        }

        const ok = await bcrypt.compare(password, row.password_hash);
        if (!ok) {
          return res.status(401).send(
            `<!DOCTYPE html>
            <link rel="stylesheet" href="/style.css" />
              <h1>Unauthorized</h1>
              <p>Invalid username or password.</p>
              <a href="/auth/login">Back</a>`,
          );
        }

        // success -> set session
        req.session.userId = row.id;
        req.session.username = username;


        console.log("Logged in user -> session.userId =", req.session.userId);
        return res.redirect("/dashboard");
      },
    );
  },
);

// POST /auth/logout -> destroy session
router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/auth/login");
  });
});

module.exports = router;

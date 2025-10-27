const express = require("express");
const bcrypt = require("bcrypt");
const { body, validationResult } = require("express-validator");
const rateLimit = require("express-rate-limit");
const db = require("../db");

const router = express.Router();

// login ratelimit
const authLimiter = rateLimit({
    windowMs: 60 * 1000,  // milisecconds
    max: 10,
    message: "Too many requests, please try again later."
});


// get /login page
router.get("/auth/login", (req, res) => {
    res.sendFile("login.html", { root: "c:/Users/farouk/projects/trying_again/views" });
});


// get /register page
router.get("/register", (req, res) => {
    res.sendFile("register.html", { root: "c:/Users/farouk/projects/trying_again/views" });
});


// register post
router.post("/auth/register", authLimiter,
body("username").trim().isLength({ min: 3, max: 20 }).withMessage("Username must be 3-20 characters.").escape(),
body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 characters long."),
async (req, res) => {
    // Check validation rules
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
    return res.status(400).send(
        `<h1>Registration Error</h1>
        <pre>${JSON.stringify(errors.array(), null, 2)}</pre>
        <a href="/auth/register">Back</a>`
    );
    }

    const { username, password } = req.body;

    try {
      // hash password with bcrypt
    const saltRounds = 12;
    const password_hash = await bcrypt.hash(password, saltRounds);

      // insert into db (prevent sql injection with placeholders)
    db.run(
        "INSERT INTO users (username, password_hash) VALUES (?, ?)",
        [username, password_hash],
        function (err) {
        if (err) {
            if (err.message.includes("UNIQUE")) {
            return res
                .status(400)
                .send(
                `<h1>Registration Error</h1>
                <p>Username already taken.</p>
                <a href="/auth/register">Back</a>`
                );
            }
            console.error("DB insert error:", err);
            return res.status(500).send("Server error.");
}

        // auto login after register
        req.session.userId = this.lastID;
        req.session.username = username;

        return res.redirect("/dashboard");
    }
    );
} catch (e) {
    console.error("Register error:", e);
    return res.status(500).send("Server error.");
}
});


// /login post
router.post("/auth/login", authLimiter,
body("username").trim().escape(),
body("password").isLength({ min: 1 }).withMessage("Password required."),
(req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
    return res.status(400).send(
        `<h1>Login Error</h1>
        <pre>${JSON.stringify(errors.array(), null, 2)}</pre>
        <a href="/auth/login">Back</a>`
    );
    }

    const { username, password } = req.body;

    // Find user by username
    db.get(
    "SELECT id, password_hash FROM users WHERE username = ?",
    [username],
    async (err, row) => {
        if (err) {
        console.error("DB lookup error:", err);
        return res.status(500).send("Server error.");
        }

        if (!row) {
        return res
            .status(401)
            .send(
            `<h1>Unauthorized</h1>
            <p>Invalid username or password.</p>
            <a href="/auth/login">Back</a>`
            );
        }

        // compare hash
        const ok = await bcrypt.compare(password, row.password_hash);
        if (!ok) {
        return res
            .status(401)
            .send(
            `<h1>Unauthorized</h1>
            <p>Invalid username or password.</p>
            <a href="/auth/login">Back</a>`
            );
        }

        // success -> create session
        req.session.userId = row.id;
        req.session.username = username;

        return res.redirect("/dashboard");
    }
    );
}
);

// /logout post
router.post("/logout", (req, res) => {
    req.session.destroy(() => {
    res.redirect("/auth/login");
});
});

module.exports = router;
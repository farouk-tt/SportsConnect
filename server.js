require("dotenv").config();

const session = require("express-session");
const helmet = require("helmet");
const path = require("path");
const authRoutes = require("./routes/auth");
const authRequired = require("./middleware/authRequired");
const db = require("./db"); // db init

const express = require("express");
const app = express();

// helmet middleware
app.use(
    helmet({
        contentSecurityPolicy: {
            useDefaults: true,
            directives: {
                "connect-src": ["'self'"],
            },
        },
    })
);


app.use(express.urlencoded({ extended: true }));
app.use(express.json());


// session for login state
app.use(
    session({
        name: "sid",
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,  // cant access cookie from js, prevents xss session theft
            sameSite: "lax", // helps with csrf
            secure: false,  // true= only https, set true in prod
            maxAge: 1000 * 60 * 60 * 2 // 2 hour session
        },
    })
);

// route auth
app.use("/", authRoutes);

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
                <li>Create "posts" table so users can post sports activities</li>
                <li>Only allow logged-in users to create/read posts</li>
                <li>Audit log who created which post</li>
            </ul>
        </body>
    </html>
`);
});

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
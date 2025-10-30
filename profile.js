
const express = require("express");
const db = require("./db");
const authRequired = require("./middleware/authRequired");
const fs = require("fs");
const path = require("path");

const router = express.Router();


router.get("/profile", authRequired, (req, res) => {
const userId = req.session.userId;

db.get(
    "SELECT username, display_name, sport, avatar_url FROM users WHERE id = ?",
    [userId],
    (err, row) => {
    if (err) {
        console.error("DB error on GET /profile:", err);
        return res.status(500).send("Internal server error");
    }

    if (!row) {
        return res.status(404).send("User not found");
    }

    // read the profile.html file
    const filePath = path.join(__dirname, "views", "profile.html");
    fs.readFile(filePath, "utf8", (err, html) => {
        if (err) {
        console.error("Error reading profile.html:", err);
        return res.status(500).send("Template not found");
        }

        const avatarSection = row.avatar_url
        ? `<img src="${row.avatar_url}" alt="avatar" class="avatar-img" />`
        : `<div class="avatar-placeholder">No avatar</div>`;

        // replace placeholders
        html = html
        .replace("{{username}}", row.username || "")
        .replace("{{display_name}}", row.display_name || "")
        .replace("{{sport}}", row.sport || "")
        .replace("{{avatar_url}}", row.avatar_url || "")
        .replace("{{avatarSection}}", avatarSection);

        res.send(html);
    });
    }
);
});


router.post("/profile", authRequired, (req, res) => {
    const userId = req.session.userId;
    const { display_name, sport, avatar_url } = req.body;

    db.run(
        "UPDATE users SET display_name = ?, sport = ?, avatar_url = ? WHERE id = ?",
        [display_name, sport, avatar_url, userId],
        (err) => {
            if (err) {
                console.error("DB error on POST /profile:", err);
                return res.status(500).send("Internal server error");
            }
            res.redirect("/profile");
        }
    );
});

module.exports = router;

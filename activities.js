const express = require("express");
const db = require("./db");
const authRequired = require("./middleware/authRequired");
const fs = require("fs");
const path = require("path");

const router = express.Router();

function escapeHtml(str) {
    return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// get /activities
router.get("/activities", authRequired, (req, res) => {
const templatePath = path.join(__dirname, "views", "activities.html");

db.all(
    "SELECT id, title, sport, location, time, creator_id FROM activities ORDER BY time ASC",
    [],
    (err, rows) => {
    if (err) {
        console.error("DB error on GET /activities:", err);
        return res.status(500).send("Internal server error");
    }

    let activityList;

    if (rows.length === 0) {
        activityList = `<p>No upcoming games yet. Be the first to post one below 👇</p>`;
    } else {
        activityList = rows.map((row) => {
            return `
            <div class="activity-card">
                <h3>${escapeHtml(row.title)}</h3>
                <p><strong>Sport:</strong> ${escapeHtml(row.sport || "")}</p>
                <p><strong>Location:</strong> ${escapeHtml(row.location || "")}</p>
                <p><strong>Time:</strong> ${escapeHtml(row.time || "")}</p>
                <p class="activity-meta">Posted by user #${row.creator_id}</p>
                <p class="activity-meta">Posted by user #${row.creator_id}</p>
                <p><a href="/invites/new?activity_id=${row.id}">Invite someone →</a></p>
            </div>
            `;
        })
        .join("");
    }

    fs.readFile(templatePath, "utf8", (err, html) => {
        if (err) {
        console.error("Error reading activities.html:", err);
        return res.status(500).send("Template not found");
        }

        html = html.replace("{{activitiesList}}", activityList);
        res.send(html);
    });
    }
);
});

// post /activities
router.post("/activities", authRequired, (req, res) => {
const { title, sport, location, time } = req.body;
const creator_id = req.session.userId;

if (!title || !sport || !location || !time) {
    return res.status(400).send(`
    <h1>Missing fields</h1>
    <p>All fields are required.</p>
    <a href="/activities">Back</a>
    `);
}

db.run(
    "INSERT INTO activities (title, sport, location, time, creator_id) VALUES (?, ?, ?, ?, ?)",
    [title, sport, location, time, creator_id],
    (err) => {
    if (err) {
        console.error("DB insert error on POST /activities:", err);
        return res.status(500).send("Internal server error");
    }

    return res.redirect("/activities");
    }
);
});


module.exports = router;
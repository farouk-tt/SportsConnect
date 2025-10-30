const express = require("express");
const db = require("./db");
const authRequired = require("./middleware/authRequired");
const rateLimit = require("express-rate-limit");
const fs = require("fs");
const path = require("path");

const router = express.Router();
const viewsPath = path.join(__dirname, "views");

// invite limiter
const inviteLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 10,
    message: "Too many invites, please try again later.",
});

// list incoming + sent events
router.get("/invites", authRequired, (req, res) => {
const userId = req.session.userId;
const username = req.session.username;

const incomingSQL = `
    SELECT i.id, i.activity_id, i.to_user, i.status, a.title, a.time, a.location, a.sport
    FROM invites i
    JOIN activities a ON a.id = i.activity_id
    WHERE i.to_user = ?
    ORDER BY i.created_at DESC
`;
const sentSQL = `
    SELECT i.id, i.activity_id, i.to_user, i.status, a.title, a.time, a.location, a.sport
    FROM invites i
    JOIN activities a ON a.id = i.activity_id
    WHERE i.from_user_id = ?
    ORDER BY i.created_at DESC
`;

db.all(incomingSQL, [username], (err, incoming) => {
    if (err) {
    console.error("DB error (incoming invites):", err);
    return res.status(500).send("Internal server error");
    }
    db.all(sentSQL, [userId], (err2, sent) => {
    if (err2) {
        console.error("DB error (sent invites):", err2);
        return res.status(500).send("Internal server error");
    }

    const filePath = path.join(viewsPath, "invites.html");
    fs.readFile(filePath, "utf8", (e3, html) => {
        if (e3) {
        console.error("Template read error:", e3);
        return res.status(500).send("Template not found");
        }

        const esc = s => String(s || "")
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

        const incomingList = incoming.length
        ? incoming.map(row => `
            <div class="invite-card">
                <p><strong>${esc(row.title)}</strong> • ${esc(row.sport)} • ${esc(row.time)} @ ${esc(row.location)}</p>
                <p>To you (${esc(username)}) — Status: <strong>${esc(row.status)}</strong></p>
                ${row.status === "pending"
                ? `<form action="/invites/${row.id}/accept" method="POST" style="display:inline;">
                    <button type="submit">Accept</button>
                    </form>`
                : ""}
            </div>
            `).join("")
        : `<p>No incoming invites.</p>`;

        const sentList = sent.length
        ? sent.map(row => `
            <div class="invite-card">
                <p><strong>${esc(row.title)}</strong> • ${esc(row.sport)} • ${esc(row.time)} @ ${esc(row.location)}</p>
                <p>To: ${esc(row.to_user)} — Status: <strong>${esc(row.status)}</strong></p>
            </div>
            `).join("")
        : `<p>No sent invites.</p>`;

        html = html
        .replace("{{incomingList}}", incomingList)
        .replace("{{sentList}}", sentList);

        res.send(html);
    });
    });
});
});

// GET /invites/new?activity_id=123 -> show form
router.get("/invites/new", authRequired, (req, res) => {
const filePath = path.join(viewsPath, "invite_new.html");
fs.readFile(filePath, "utf8", (err, html) => {
    if (err) {
    console.error("Template read error:", err);
    return res.status(500).send("Template not found");
    }
    const activityId = String(req.query.activity_id || "");
    res.send(html.replace("{{activity_id}}", activityId));
});
});

// POST /invites -> create invite
router.post("/invites", authRequired, inviteLimiter, (req, res) => {
const from_user_id = req.session.userId;
const { activity_id, to_user } = req.body;

if (!activity_id || !to_user) {
    return res.status(400).send("Missing activity_id or to_user");
}

  // Optional: ensure activity exists
db.get("SELECT id FROM activities WHERE id = ?", [activity_id], (err, row) => {
    if (err) {
    console.error("DB read error:", err);
    return res.status(500).send("Internal server error");
    }
    if (!row) {
    return res.status(400).send("Invalid activity_id");
    }

    db.run(
    "INSERT INTO invites (activity_id, from_user_id, to_user, status) VALUES (?, ?, ?, 'pending')",
    [activity_id, from_user_id, to_user.trim()],
    (err2) => {
        if (err2) {
        console.error("DB insert error (invite):", err2);
        return res.status(500).send("Internal server error");
        }
        return res.redirect("/invites");
    }
    );
});
});

// POST /invites/:id/accept -> mark as accepted (only the recipient can accept)
router.post("/invites/:id/accept", authRequired, (req, res) => {
const inviteId = req.params.id;
const myUsername = req.session.username;

db.run(
    "UPDATE invites SET status = 'accepted' WHERE id = ? AND to_user = ? AND status = 'pending'",
    [inviteId, myUsername],
    function (err) {
    if (err) {
        console.error("DB update error (accept):", err);
        return res.status(500).send("Internal server error");
    }
      // if changes === 0, either not your invite or already accepted -> ignore quietly
    return res.redirect("/invites");
    }
);
});

module.exports = router;

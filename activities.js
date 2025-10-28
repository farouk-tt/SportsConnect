const express = require("express");
const db = require("./db");
const authRequired = require("./middleware/authRequired");

const router = express.Router();

router.get("/activities", authRequired, (req, res) => {
    db.all("SELECT * FROM activities ORDER BY time ASC", [], (err, rows) => {
        if (err) {
            console.error("DB error on GET /activities:", err);
            return res.status(500).send("Internal server error");
        }

        let activityList = rows.map(row =>`
            <div class="activity">
                <h3>${row.title}</h3>
                <p>Sport: ${row.sport}</p>
                <p>Location: ${row.location}</p>
                <p>Time: ${row.time}</p>
            </div>
        `).join("");

        if (rows.length === 0) activityList = "<p>No upcoming games yet.</p>";

        res.send(`
            <!DOCTYPE html>
            <html>
                <head>
                    <meta charset="utf-8" />
                    <title>Upcoming Games</title>
                    <link rel="stylesheet" href="/style.css" />
                </head>
                <body>
                    <h2>Upcoming Games</h2>
                    ${activityList}
                    <p><a href="/dashboard">Back to Dashboard</a></p>
                </body>
            </html>
        `)
    })
})

router.post("/activities", authRequired, (req, res) => {
    const { title, sport, location, time } = req.body;
    const creator_id = req.session.userId;

    db.run(
        "INSERT INTO activities (title, sport, location, time, creator_id) VALUES (?, ?, ?, ?, ?)",
        [title, sport, location, time, creator_id],
        (err) => {
            if (err) {
                console.error("DB error on POST /activities:", err);
                return res.status(500).send("Error creating activity");
            }
            res.redirect("/activities");
        }
    );
});


module.exports = router;
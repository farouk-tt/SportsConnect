// db.js
const sqlite3 = require("sqlite3").verbose();
const path = require("path");

// create/open database file in project folder
const dbPath = path.join(__dirname, "app.db");
const db = new sqlite3.Database(dbPath);

// create users table if not exists
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
});

module.exports = db;

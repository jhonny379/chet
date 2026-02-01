const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'chat.db');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Erro ao conectar ao banco de dados:', err.message);
    } else {
        console.log('Conectado ao banco de dados SQLite.');
    }
});

function initDb() {
    db.serialize(() => {
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            photo_url TEXT,
            approved INTEGER DEFAULT 0
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS messages (
            id TEXT PRIMARY KEY,
            user_id TEXT,
            user_name TEXT,
            user_photo TEXT,
            content TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            is_bot INTEGER DEFAULT 0
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS quiz_attempts (
            id TEXT PRIMARY KEY,
            answers TEXT,
            correct_count INTEGER,
            traps_hit INTEGER,
            reason TEXT,
            meaning TEXT,
            agree INTEGER,
            passed INTEGER,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        db.all("PRAGMA table_info(users)", [], (err, cols) => {
            if (err) return;
            const hasApproved = cols.some(c => c.name === 'approved');
            if (!hasApproved) {
                db.run("ALTER TABLE users ADD COLUMN approved INTEGER DEFAULT 0");
            }
        });
    });
}

initDb();

module.exports = db;

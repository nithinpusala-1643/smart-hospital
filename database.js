const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'hospital.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS doctors (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            dept TEXT NOT NULL,
            ward TEXT NOT NULL,
            fee TEXT NOT NULL,
            slots TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'Available'
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS appointments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            doctor_id INTEGER NOT NULL,
            patient TEXT NOT NULL,
            phone TEXT NOT NULL,
            appt_date TEXT NOT NULL,
            reason TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'Confirmed',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (doctor_id) REFERENCES doctors(id)
        )
    `);

    db.get("SELECT COUNT(*) AS count FROM doctors", (err, row) => {
        if (err) {
            console.error("Error checking doctors table:", err.message);
            return;
        }
        if (row.count === 0) {
            const stmt = db.prepare(`
                INSERT INTO doctors (name, dept, ward, fee, slots, status)
                VALUES (?, ?, ?, ?, ?, ?)
            `);

            const seedDoctors = [
                ["Dr. Ananya Rao", "Cardiology", "Cardio Wing B", "₹800", "10:00 AM - 2:00 PM", "Available"],
                ["Dr. Karthik Nair", "Orthopedics", "Ortho Block A", "₹650", "11:00 AM - 4:00 PM", "Available"],
                ["Dr. Meera Krishnan", "General Medicine", "OPD Floor 1", "₹500", "09:00 AM - 1:00 PM", "Busy"],
                ["Dr. Rohan Deshmukh", "Pediatrics", "Child Care Wing", "₹600", "02:00 PM - 6:00 PM", "Available"]
            ];

            seedDoctors.forEach(doc => stmt.run(doc));
            stmt.finalize();
            console.log("Seeded doctors into hospital.db");
        }
    });
});

module.exports = db;

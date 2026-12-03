const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Get all doctors (with optional search & department filter)
app.get('/api/doctors', (req, res) => {
    const { search, dept } = req.query;
    let query = "SELECT * FROM doctors WHERE 1=1";
    const params = [];

    if (dept && dept !== 'All') {
        query += " AND dept = ?";
        params.push(dept);
    }

    if (search && search.trim()) {
        query += " AND (name LIKE ? OR dept LIKE ? OR ward LIKE ?)";
        const term = `%${search.trim()}%`;
        params.push(term, term, term);
    }

    query += " ORDER BY id ASC";

    db.all(query, params, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Get all appointments joined with doctor info
app.get('/api/appointments', (req, res) => {
    const query = `
        SELECT a.*, d.name AS doctor_name, d.dept AS doctor_dept
        FROM appointments a
        JOIN doctors d ON a.doctor_id = d.id
        ORDER BY a.id DESC
    `;
    db.all(query, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Book a new appointment
app.post('/api/appointments', (req, res) => {
    const { doctor_id, patient, phone, appt_date, reason } = req.body;
    if (!doctor_id || !patient || !phone || !appt_date || !reason) {
        return res.status(400).json({ error: "All fields are required." });
    }

    const query = `
        INSERT INTO appointments (doctor_id, patient, phone, appt_date, reason)
        VALUES (?, ?, ?, ?, ?)
    `;
    db.run(query, [Number(doctor_id), patient, phone, appt_date, reason], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ id: this.lastID, message: "Appointment booked successfully!" });
    });
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Smart Hospital server running at http://localhost:${PORT}`);
});

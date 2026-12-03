const DOCTORS = [
    { id: 1, name: "Dr. Ananya Rao", dept: "Cardiology", ward: "Cardio Wing B", fee: "₹800", slots: "10:00 AM - 2:00 PM", status: "Available" },
    { id: 2, name: "Dr. Karthik Nair", dept: "Orthopedics", ward: "Ortho Block A", fee: "₹650", slots: "11:00 AM - 4:00 PM", status: "Available" },
    { id: 3, name: "Dr. Meera Krishnan", dept: "General Medicine", ward: "OPD Floor 1", fee: "₹500", slots: "09:00 AM - 1:00 PM", status: "Busy" },
    { id: 4, name: "Dr. Rohan Deshmukh", dept: "Pediatrics", ward: "Child Care Wing", fee: "₹600", slots: "02:00 PM - 6:00 PM", status: "Available" }
];

const WARDS = [
    { label: "General Ward Beds Free", value: "24 / 60" },
    { label: "ICU Beds Available", value: "5 / 16" },
    { label: "Emergency ER Status", value: "Open 24x7" },
    { label: "Avg. OPD Wait Time", value: "~15 mins" }
];

let memoryAppts = [];

function readAppts() {
    try {
        const saved = window.localStorage.getItem('medipulse_appts');
        if (saved) memoryAppts = JSON.parse(saved);
    } catch (_) {}
    return memoryAppts;
}

function writeAppts(list) {
    memoryAppts = list;
    try {
        window.localStorage.setItem('medipulse_appts', JSON.stringify(list));
    } catch (_) {}
}

function switchTab(tabName, btnEl) {
    document.querySelectorAll('.tab-section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(`tab-${tabName}`).classList.add('active');
    if (btnEl) btnEl.classList.add('active');
    if (tabName === 'appointments') renderAppointments();
}

function renderStats() {
    document.getElementById('stats-grid').innerHTML = WARDS.map(w => `
        <div class="stat-card">
            <div class="stat-value">${w.value}</div>
            <div class="stat-label">${w.label}</div>
        </div>
    `).join('');
}

function populateDoctorSelect() {
    const select = document.getElementById('doctor-select');
    select.innerHTML = DOCTORS.map(d => `<option value="${d.id}">${d.name} — ${d.dept} (${d.fee})</option>`).join('');
}

function fetchDoctors() {
    const q = document.getElementById('search-input').value.toLowerCase();
    const dept = document.getElementById('dept-filter').value;

    const filtered = DOCTORS.filter(d => {
        const deptOk = dept === 'All' || d.dept === dept;
        const searchOk = !q ||
            d.name.toLowerCase().includes(q) ||
            d.dept.toLowerCase().includes(q) ||
            d.ward.toLowerCase().includes(q);
        return deptOk && searchOk;
    });

    const grid = document.getElementById('doctors-grid');
    if (filtered.length === 0) {
        grid.innerHTML = `<p style="color:#64748b; grid-column:1/-1; text-align:center;">No doctors found for this filter.</p>`;
        return;
    }

    grid.innerHTML = filtered.map(d => `
        <div class="card">
            <div>
                <div class="card-header">
                    <div>
                        <h3>${d.name}</h3>
                        <div style="color:#64748b; font-size:0.9rem;">${d.dept} • ${d.ward}</div>
                    </div>
                    <span class="badge ${d.status}">${d.status}</span>
                </div>
                <div class="meta">
                    <div>🕒 Timings: ${d.slots}</div>
                    <div>💳 Consultation: ${d.fee}</div>
                </div>
            </div>
            <button class="btn-primary" onclick="quickBook(${d.id})">Book Slot</button>
        </div>
    `).join('');
}

function quickBook(docId) {
    document.getElementById('doctor-select').value = docId;
    switchTab('book', document.querySelectorAll('.nav-btn')[2]);
}

function submitAppointment(e) {
    e.preventDefault();
    const doc = DOCTORS.find(d => d.id === Number(document.getElementById('doctor-select').value));
    const list = [...readAppts()];

    list.unshift({
        id: Date.now(),
        patient: document.getElementById('patient-name').value.trim(),
        phone: document.getElementById('patient-phone').value.trim(),
        doctor_name: doc ? doc.name : 'Specialist',
        doctor_dept: doc ? doc.dept : 'OPD',
        appt_date: document.getElementById('appt-date').value,
        reason: document.getElementById('appt-reason').value.trim(),
        status: 'Confirmed'
    });

    writeAppts(list);
    document.getElementById('appt-count').innerText = list.length;
    document.getElementById('book-form').reset();
    alert('Appointment booked!');
    fetchAppointments();
    switchTab('appointments', document.querySelectorAll('.nav-btn')[1]);
}

function fetchAppointments() {
    const list = readAppts();
    document.getElementById('appt-count').innerText = list.length;
    const container = document.getElementById('appointments-list');

    if (list.length === 0) {
        container.innerHTML = `<p style="color:#64748b;">No appointments booked yet.</p>`;
        return;
    }

    container.innerHTML = list.map(a => `
        <div class="appt-card">
            <div>
                <h3>${a.patient} <span style="font-size:0.85rem; color:#64748b;">(${a.phone})</span></h3>
                <p style="font-size:0.9rem;">
                    <strong>${a.doctor_name}</strong> (${a.doctor_dept}) • Date: <strong>${a.appt_date}</strong>
                </p>
                <p style="font-size:0.85rem; color:#64748b;">Reason: ${a.reason}</p>
            </div>
            <span class="badge Available">${a.status || 'Confirmed'}</span>
        </div>
    `).join('');
}

document.addEventListener('DOMContentLoaded', () => {
    renderStats();
    populateDoctorSelect();
    fetchDoctors();
    fetchAppointments();
});

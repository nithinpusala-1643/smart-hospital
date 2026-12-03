const API_URL = '/api';

const WARDS = [
    { label: 'General Ward Beds Free', value: '24 / 60' },
    { label: 'ICU Beds Available', value: '5 / 16' },
    { label: 'Emergency ER Status', value: 'Open 24x7' },
    { label: 'Avg. OPD Wait Time', value: '~15 mins' }
];

function switchTab(tabName, btnEl) {
    document.querySelectorAll('.tab-section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(`tab-${tabName}`).classList.add('active');
    if (btnEl) btnEl.classList.add('active');
    if (tabName === 'appointments') fetchAppointments();
}

function renderStats() {
    document.getElementById('stats-grid').innerHTML = WARDS.map(w => `
        <div class="stat-card">
            <div class="stat-value">${w.value}</div>
            <div class="stat-label">${w.label}</div>
        </div>
    `).join('');
}

async function fetchDoctors() {
    const search = document.getElementById('search-input').value;
    const dept = document.getElementById('dept-filter').value;
    const params = new URLSearchParams({ search, dept });

    const res = await fetch(`${API_URL}/doctors?${params}`);
    const doctors = await res.json();

    const select = document.getElementById('doctor-select');
    if (select.options.length === 0 && doctors.length > 0) {
        select.innerHTML = doctors
            .map(d => `<option value="${d.id}">${d.name} — ${d.dept} (${d.fee})</option>`)
            .join('');
    }

    document.getElementById('doctors-grid').innerHTML = doctors.map(d => `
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

async function submitAppointment(e) {
    e.preventDefault();
    const payload = {
        doctor_id: Number(document.getElementById('doctor-select').value),
        patient: document.getElementById('patient-name').value.trim(),
        phone: document.getElementById('patient-phone').value.trim(),
        appt_date: document.getElementById('appt-date').value,
        reason: document.getElementById('appt-reason').value.trim()
    };

    const res = await fetch(`${API_URL}/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    if (!res.ok) {
        alert('Could not save appointment.');
        return;
    }

    document.getElementById('book-form').reset();
    alert('Appointment booked!');
    await fetchAppointments();
    switchTab('appointments', document.querySelectorAll('.nav-btn')[1]);
}

async function fetchAppointments() {
    const res = await fetch(`${API_URL}/appointments`);
    const list = await res.json();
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

document.addEventListener('DOMContentLoaded', async () => {
    renderStats();
    await fetchDoctors();
    await fetchAppointments();
});

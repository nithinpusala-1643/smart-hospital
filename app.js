const SUPABASE_URL = 'https://fjxjvzhpntdhrlwbpqzg.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_sGqZtQ0iNVtwVxy_uLeaew_RT-7tOHH';

const HEADERS = {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json'
};

const WARDS = [
    { label: 'General Ward Beds Free', value: '24 / 60' },
    { label: 'ICU Beds Available', value: '5 / 16' },
    { label: 'Emergency ER Status', value: 'Open 24x7' },
    { label: 'Avg. OPD Wait Time', value: '~15 mins' }
];

let doctorsCache = [];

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

function populateDoctorSelect() {
    const select = document.getElementById('doctor-select');
    select.innerHTML = doctorsCache
        .map(d => `<option value="${d.id}">${d.name} — ${d.dept} (${d.fee})</option>`)
        .join('');
}

function renderDoctors() {
    const q = document.getElementById('search-input').value.toLowerCase();
    const dept = document.getElementById('dept-filter').value;

    const filtered = doctorsCache.filter(d => {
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

async function fetchDoctors() {
    const grid = document.getElementById('doctors-grid');
    try {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/doctors?select=*&order=id.asc`, {
            headers: HEADERS
        });
        if (!res.ok) {
            const errText = await res.text();
            grid.innerHTML = `<p style="color:#dc2626; grid-column:1/-1; text-align:center;">Doctors error (${res.status}): ${errText}</p>`;
            return;
        }
        doctorsCache = await res.json();
        populateDoctorSelect();
        renderDoctors();
    } catch (err) {
        grid.innerHTML = `<p style="color:#dc2626; grid-column:1/-1; text-align:center;">Network error loading doctors: ${err.message}</p>`;
    }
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

    try {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/appointments`, {
            method: 'POST',
            headers: { ...HEADERS, Prefer: 'return=representation' },
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            const errText = await res.text();
            alert(`Booking failed (${res.status}): ${errText}`);
            return;
        }

        document.getElementById('book-form').reset();
        alert('Appointment saved to Supabase!');
        await fetchAppointments();
        switchTab('appointments', document.querySelectorAll('.nav-btn')[1]);
    } catch (err) {
        alert(`Network error booking appointment: ${err.message}`);
    }
}

async function fetchAppointments() {
    const container = document.getElementById('appointments-list');
    try {
        const res = await fetch(
            `${SUPABASE_URL}/rest/v1/appointments?select=*,doctors(name,dept)&order=id.desc`,
            { headers: HEADERS }
        );
        if (!res.ok) {
            const errText = await res.text();
            container.innerHTML = `<p style="color:#dc2626;">Appointments error (${res.status}): ${errText}</p>`;
            return;
        }

        const list = await res.json();
        document.getElementById('appt-count').innerText = list.length;

        if (list.length === 0) {
            container.innerHTML = `<p style="color:#64748b;">No appointments booked yet.</p>`;
            return;
        }

        container.innerHTML = list.map(a => `
            <div class="appt-card">
                <div>
                    <h3>${a.patient} <span style="font-size:0.85rem; color:#64748b;">(${a.phone})</span></h3>
                    <p style="font-size:0.9rem;">
                        <strong>${a.doctors?.name || 'Specialist'}</strong> (${a.doctors?.dept || 'OPD'}) •
                        Date: <strong>${a.appt_date}</strong>
                    </p>
                    <p style="font-size:0.85rem; color:#64748b;">Reason: ${a.reason}</p>
                </div>
                <span class="badge Available">${a.status || 'Confirmed'}</span>
            </div>
        `).join('');
    } catch (err) {
        container.innerHTML = `<p style="color:#dc2626;">Network error loading appointments: ${err.message}</p>`;
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    renderStats();
    await fetchDoctors();
    await fetchAppointments();
});

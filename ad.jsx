import React, { useEffect, useState } from "react";
// SehatSathi - Single-file React PWA demo
// Features implemented:
// - Health Worker (ASHA) dashboard: register patients, upload vitals, track follow-ups, vaccination schedule
// - Offline-first storage using IndexedDB
// - Automatic sync when back online (mock API endpoint)
// - Admin Dashboard: totals, areas coverage, doctor availability (mock)

// NOTE: This is a minimal, self-contained example for learning and prototyping.
// For production: split files, add proper styling, validation, auth, and real API endpoints.

/* ---------- IndexedDB helper (lightweight) ---------- */
const DB_NAME = "sehat_sathi_db";
const DB_VERSION = 1;
const STORE_PATIENTS = "patients";

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_PATIENTS)) {
        const store = db.createObjectStore(STORE_PATIENTS, { keyPath: "id", autoIncrement: true });
        store.createIndex("byArea", "area", { unique: false });
        store.createIndex("bySynced", "synced", { unique: false });
      }
    };
    req.onsuccess = (e) => resolve(e.target.result);
    req.onerror = (e) => reject(e.target.error);
  });
}

async function addPatientToDB(patient) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PATIENTS, "readwrite");
    const store = tx.objectStore(STORE_PATIENTS);
    const req = store.add(patient);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getAllPatientsFromDB() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PATIENTS, "readonly");
    const store = tx.objectStore(STORE_PATIENTS);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

async function updatePatientInDB(id, updates) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PATIENTS, "readwrite");
    const store = tx.objectStore(STORE_PATIENTS);
    const getReq = store.get(id);
    getReq.onsuccess = () => {
      const record = getReq.result;
      if (!record) return reject(new Error("Record not found"));
      const updated = { ...record, ...updates };
      const putReq = store.put(updated);
      putReq.onsuccess = () => resolve(putReq.result);
      putReq.onerror = () => reject(putReq.error);
    };
    getReq.onerror = () => reject(getReq.error);
  });
}

/* ---------- Mock sync API ---------- */
// In this demo, syncToServer posts to a mock endpoint. Replace with real API.
async function syncToServer(record) {
  // Simulate network latency and server success
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({ success: true, serverId: `srv-${record.id}` });
    }, 800);
  });
}

/* ---------- Sync Engine ---------- */
async function syncPendingPatients(onProgress) {
  const patients = await getAllPatientsFromDB();
  const pending = patients.filter((p) => !p.synced);
  for (let i = 0; i < pending.length; i++) {
    const p = pending[i];
    onProgress && onProgress({ index: i + 1, total: pending.length, patient: p });
    try {
      const resp = await syncToServer(p);
      if (resp && resp.success) {
        await updatePatientInDB(p.id, { synced: true, serverId: resp.serverId });
      }
    } catch (err) {
      console.error("Sync failed for", p.id, err);
    }
  }
}

/* ---------- Utility Components ---------- */
function useOnlineStatus() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);
  return online;
}

/* ---------- Health Worker (ASHA) Dashboard ---------- */
function HealthWorkerDashboard({ onNavigate }) {
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [area, setArea] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [patients, setPatients] = useState([]);
  const [message, setMessage] = useState("");
  const online = useOnlineStatus();

  useEffect(() => {
    loadPatients();
  }, []);

  useEffect(() => {
    if (online) {
      setMessage("Online — attempting sync...");
      syncPendingPatients((p) => setMessage(`Syncing ${p.index}/${p.total}: ${p.patient.name}`)).then(() => {
        loadPatients();
        setTimeout(() => setMessage("All synced"), 500);
      });
    } else {
      setMessage("Offline — data saved locally");
    }
  }, [online]);

  async function loadPatients() {
    const all = await getAllPatientsFromDB();
    setPatients(all.sort((a, b) => b.id - a.id));
  }

  async function handleAddPatient(e) {
    e.preventDefault();
    if (!name || !age || !area) return alert("Please enter name, age and area");
    const patient = {
      name,
      age: Number(age),
      area,
      symptoms,
      vitals: [], // array of { date, bp, sugar, weight }
      followUps: [],
      vaccinated: false,
      synced: false,
      createdAt: new Date().toISOString(),
    };
    await addPatientToDB(patient);
    setName("");
    setAge("");
    setArea("");
    setSymptoms("");
    await loadPatients();
    setMessage(online ? "Saved and will sync shortly" : "Saved offline");
  }

  async function handleAddVitals(id) {
    const bp = prompt("Enter BP (e.g. 120/80):");
    const sugar = prompt("Enter blood sugar (mg/dL):");
    const weight = prompt("Enter weight (kg):");
    if (!bp && !sugar && !weight) return;
    const vit = { date: new Date().toISOString(), bp, sugar, weight };
    const patient = patients.find((p) => p.id === id);
    const updated = { vitals: [...patient.vitals, vit] };
    await updatePatientInDB(id, updated);
    await loadPatients();
  }

  async function toggleVaccinated(id) {
    const patient = patients.find((p) => p.id === id);
    await updatePatientInDB(id, { vaccinated: !patient.vaccinated });
    await loadPatients();
  }

  async function scheduleFollowUp(id) {
    const date = prompt("Enter follow-up date (YYYY-MM-DD):");
    if (!date) return;
    const patient = patients.find((p) => p.id === id);
    const fups = patient.followUps || [];
    fups.push({ date, done: false });
    await updatePatientInDB(id, { followUps: fups });
    await loadPatients();
  }

  return (
    <div style={{ padding: 20 }}>
      <h2>ASHA / Health Worker Dashboard</h2>
      <div style={{ marginBottom: 10 }}>
        <button onClick={() => onNavigate('admin')}>Go to Admin Dashboard</button>
      </div>
      <div style={{ marginBottom: 12 }}>
        <strong>Status:</strong> {navigator.onLine ? 'Online' : 'Offline'} — {message}
      </div>

      <form onSubmit={handleAddPatient} style={{ marginBottom: 16, background: '#f7f7f7', padding: 12, borderRadius: 6 }}>
        <h3>Register New Patient</h3>
        <div>
          <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <input placeholder="Age" value={age} onChange={(e) => setAge(e.target.value)} />
        </div>
        <div>
          <input placeholder="Area / Village" value={area} onChange={(e) => setArea(e.target.value)} />
        </div>
        <div>
          <input placeholder="Symptoms (optional)" value={symptoms} onChange={(e) => setSymptoms(e.target.value)} />
        </div>
        <div style={{ marginTop: 8 }}>
          <button type="submit">Save Offline</button>
        </div>
      </form>

      <h3>Patients (local)</h3>
      <div>
        {patients.length === 0 && <div>No patients yet</div>}
        {patients.map((p) => (
          <div key={p.id} style={{ border: '1px solid #ddd', padding: 8, marginBottom: 8, borderRadius: 6 }}>
            <div><strong>{p.name}</strong> — Age: {p.age} — Area: {p.area}</div>
            <div>Synced: {p.synced ? 'Yes' : 'No'}</div>
            <div>Vaccinated: {p.vaccinated ? 'Yes' : 'No'}</div>
            <div>Created: {new Date(p.createdAt).toLocaleString()}</div>
            <div style={{ marginTop: 6 }}>
              <button onClick={() => handleAddVitals(p.id)}>Add Vitals</button>{' '}
              <button onClick={() => toggleVaccinated(p.id)}>{p.vaccinated ? 'Unmark Vaccinated' : 'Mark Vaccinated'}</button>{' '}
              <button onClick={() => scheduleFollowUp(p.id)}>Schedule Follow-up</button>
            </div>
            <div style={{ marginTop: 6 }}>
              <details>
                <summary>Vitals & Follow-ups</summary>
                <div>
                  <strong>Vitals</strong>
                  <ul>
                    {(p.vitals || []).map((v, idx) => (
                      <li key={idx}>{new Date(v.date).toLocaleString()} — BP: {v.bp} — Sugar:{v.sugar} — Wt:{v.weight}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <strong>Follow-ups</strong>
                  <ul>
                    {(p.followUps || []).map((f, idx) => (
                      <li key={idx}>{f.date} — {f.done ? 'Done' : 'Pending'}</li>
                    ))}
                  </ul>
                </div>
              </details>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Admin Dashboard ---------- */
function AdminDashboard({ onNavigate }) {
  const [patients, setPatients] = useState([]);
  const [stats, setStats] = useState({ total: 0, unsynced: 0, areas: {} });

  useEffect(() => {
    loadAll();
  }, []);

  async function loadAll() {
    const all = await getAllPatientsFromDB();
    setPatients(all);
    const total = all.length;
    const unsynced = all.filter((p) => !p.synced).length;
    const areas = {};
    all.forEach((p) => {
      areas[p.area] = (areas[p.area] || 0) + 1;
    });
    setStats({ total, unsynced, areas });
  }

  return (
    <div style={{ padding: 20 }}>
      <h2>Admin Dashboard</h2>
      <div style={{ marginBottom: 10 }}>
        <button onClick={() => onNavigate('asha')}>Go to ASHA Dashboard</button>
      </div>

      <div style={{ marginBottom: 12 }}>
        <strong>Total Patients Served:</strong> {stats.total}
      </div>
      <div style={{ marginBottom: 12 }}>
        <strong>Unsynced Records:</strong> {stats.unsynced}
      </div>

      <div style={{ marginBottom: 12 }}>
        <strong>Coverage by Area:</strong>
        <ul>
          {Object.entries(stats.areas).length === 0 && <li>No data</li>}
          {Object.entries(stats.areas).map(([area, count]) => (
            <li key={area}>{area}: {count} patients</li>
          ))}
        </ul>
      </div>

      <div style={{ marginTop: 16 }}>
        <h3>All Patient Records</h3>
        <div>
          {patients.map((p) => (
            <div key={p.id} style={{ border: '1px solid #eee', padding: 8, marginBottom: 6 }}>
              <div><strong>{p.name}</strong> — {p.area} — Synced: {p.synced ? 'Yes' : 'No'}</div>
              <div>Vitals: {(p.vitals || []).length} — Follow-ups: {(p.followUps || []).length}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ marginTop: 20 }}>
        <h4>Doctor Availability (Mock)</h4>
        <p>Online doctors: 6</p>
        <p>Assigned villages: 18</p>
      </div>
    </div>
  );
}

/* ---------- Root App ---------- */
export default function App() {
  const [view, setView] = useState('asha');
  const online = useOnlineStatus();

  useEffect(() => {
    // Try auto-sync every minute if online
    let timer = null;
    if (online) {
      syncPendingPatients(() => {});
    }
    timer = setInterval(() => {
      if (navigator.onLine) syncPendingPatients(() => {});
    }, 60_000);
    return () => clearInterval(timer);
  }, [online]);

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', maxWidth: 900, margin: '0 auto' }}>
      <header style={{ background: '#0b66c3', color: 'white', padding: 12, borderRadius: 6, marginTop: 12 }}>
        <h1>SehatSathi - Telemedicine PWA (Prototype)</h1>
      </header>
      <main>
        {view === 'asha' && <HealthWorkerDashboard onNavigate={(v) => setView(v)} />}
        {view === 'admin' && <AdminDashboard onNavigate={(v) => setView(v)} />}
      </main>
      <footer style={{ textAlign: 'center', marginTop: 24, color: '#666' }}>
        <small>Prototype — stores data in your browser's IndexedDB. Works offline and syncs when online.</small>
      </footer>
    </div>
  );
}

/* ---------- Service worker registration (to be added in index.html or entry file) ---------- */
/*
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then(reg => {
      console.log('SW registered', reg);
    }).catch(err => console.error('SW failed', err));
  });
}
*/

/* ---------- Example simple service worker (sw.js) ---------- */
/*
const CACHE_NAME = 'sehat-sathi-cache-v1';
const ASSETS = [ '/', '/index.html', '/static/js/bundle.js' ];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)));
});
self.addEventListener('fetch', (e) => {
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
*/

/* ---------- Manifest (manifest.json) ---------- */
/*
{
  "name": "SehatSathi",
  "short_name": "SehatSathi",
  "start_url": ".",
  "display": "standalone",
  "background_color": "#ffffff",
  "description": "Offline-first telemedicine for rural health workers",
  "icons": [ { "src": "/icons/192.png", "sizes": "192x192" } ]
}
*/

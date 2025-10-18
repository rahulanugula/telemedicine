// IndexedDB setup
let db;
const request = indexedDB.open("SehatSathiDB", 1);

request.onupgradeneeded = function(event) {
  db = event.target.result;
  db.createObjectStore("patients", { keyPath: "id", autoIncrement: true });
};

request.onsuccess = function(event) {
  db = event.target.result;
  displayPatients();
  updateAdminStats();
};

request.onerror = function(event) {
  console.error("IndexedDB error:", event.target.errorCode);
};

// Switch between ASHA and Admin sections
function showSection(sectionId) {
  document.querySelectorAll("section").forEach(section => section.classList.remove("active"));
  document.getElementById(sectionId).classList.add("active");
}

// Add patient record
document.getElementById("patientForm").addEventListener("submit", function(e) {
  e.preventDefault();
  
  const patient = {
    name: document.getElementById("patientName").value,
    age: parseInt(document.getElementById("patientAge").value),
    village: document.getElementById("village").value,
    bp: document.getElementById("bp").value,
    sugar: document.getElementById("sugar").value,
    weight: document.getElementById("weight").value,
    synced: false
  };

  const transaction = db.transaction(["patients"], "readwrite");
  transaction.objectStore("patients").add(patient);

  transaction.oncomplete = () => {
    alert("Patient Registered Offline!");
    document.getElementById("patientForm").reset();
    displayPatients();
    updateAdminStats();
  };
});

// Display patients in ASHA dashboard
function displayPatients() {
  const transaction = db.transaction(["patients"], "readonly");
  const store = transaction.objectStore("patients");
  const list = document.getElementById("patientList");
  list.innerHTML = "";

  store.openCursor().onsuccess = function(event) {
    const cursor = event.target.result;
    if (cursor) {
      const patient = cursor.value;
      const li = document.createElement("li");
      li.textContent = `${patient.name} (Age: ${patient.age}, Village: ${patient.village}) - Synced: ${patient.synced}`;
      list.appendChild(li);
      cursor.continue();
    }
  };
}

// Simulate syncing data with server
function syncData() {
  const transaction = db.transaction(["patients"], "readwrite");
  const store = transaction.objectStore("patients");

  store.openCursor().onsuccess = function(event) {
    const cursor = event.target.result;
    if (cursor) {
      const patient = cursor.value;
      if (!patient.synced) {
        // Simulate server sync
        console.log("Syncing patient:", patient);
        patient.synced = true;
        cursor.update(patient);
      }
      cursor.continue();
    } else {
      alert("All data synced!");
      displayPatients();
      updateAdminStats();
    }
  };
}

// Update Admin Dashboard stats
function updateAdminStats() {
  const transaction = db.transaction(["patients"], "readonly");
  const store = transaction.objectStore("patients");
  
  let total = 0;
  let unsynced = 0;

  store.openCursor().onsuccess = function(event) {
    const cursor = event.target.result;
    if (cursor) {
      total++;
      if (!cursor.value.synced) unsynced++;
      cursor.continue();
    } else {
      document.getElementById("totalPatients").textContent = total;
      document.getElementById("unsyncedRecords").textContent = unsynced;
      document.getElementById("doctorAvailability").textContent = Math.random() > 0.2 ? "Available" : "Busy";
    }
  };
}

// Generate simple report
function generateReport() {
  const transaction = db.transaction(["patients"], "readonly");
  const store = transaction.objectStore("patients");

  const patients = [];
  store.openCursor().onsuccess = function(event) {
    const cursor = event.target.result;
    if (cursor) {
      patients.push(cursor.value);
      cursor.continue();
    } else {
      document.getElementById("reportOutput").textContent = JSON.stringify(patients, null, 2);
    }
  };
}

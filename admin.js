/* ==========================================================================
   admin.js — Admin Dashboard: KPIs, Charts, Doctors CRUD, Appointments & Patients
   ========================================================================== */

function initAdminDashboard() {
  const adminRoot = document.getElementById("admin-dashboard-root");
  if (!adminRoot) return;

  const adminSession = requireAdminAuth();
  if (!adminSession) return;

  let editingDoctorId = null;

  /* ------------------------------------------------------------------------
     1. Overview KPI Cards & Visual Charts (Vanilla Canvas + CSS Bars)
     ------------------------------------------------------------------------ */
  function renderOverviewStats() {
    const patients = getData(STORAGE_KEYS.PATIENTS, []);
    const doctors = getData(STORAGE_KEYS.DOCTORS, []);
    const appointments = getData(STORAGE_KEYS.APPOINTMENTS, []);

    const pending = appointments.filter(function (a) { return a.status === "Pending"; }).length;
    const confirmed = appointments.filter(function (a) { return a.status === "Confirmed"; }).length;
    const completed = appointments.filter(function (a) { return a.status === "Completed"; }).length;
    const cancelled = appointments.filter(function (a) { return a.status === "Cancelled"; }).length;

    document.getElementById("admin-kpi-patients").textContent = patients.length;
    document.getElementById("admin-kpi-doctors").textContent = doctors.length;
    document.getElementById("admin-kpi-appointments").textContent = appointments.length;
    document.getElementById("admin-kpi-pending").textContent = pending;
    document.getElementById("admin-kpi-confirmed").textContent = confirmed;
    document.getElementById("admin-kpi-cancelled").textContent = cancelled;

    drawStatusDonutChart(pending, confirmed, completed, cancelled);
    renderDepartmentBarChart(appointments);
  }

  // Draw a crisp Donut Chart using HTML5 Canvas (zero external libraries)
  function drawStatusDonutChart(pending, confirmed, completed, cancelled) {
    const canvas = document.getElementById("status-donut-canvas");
    const legendEl = document.getElementById("status-chart-legend");
    if (!canvas || !canvas.getContext) return;

    const ctx = canvas.getContext("2d");
    const total = pending + confirmed + completed + cancelled;
    const data = [
      { label: "Confirmed", value: confirmed, color: "#15803d" },
      { label: "Pending",   value: pending,   color: "#d97706" },
      { label: "Completed", value: completed, color: "#1d6fd6" },
      { label: "Cancelled", value: cancelled, color: "#dc2626" }
    ];

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = 64;

    if (total === 0) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 22;
      ctx.stroke();
    } else {
      let startAngle = -Math.PI / 2;
      data.forEach(function (slice) {
        if (slice.value <= 0) return;
        const sliceAngle = (slice.value / total) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
        ctx.strokeStyle = slice.color;
        ctx.lineWidth = 22;
        ctx.stroke();
        startAngle += sliceAngle;
      });
    }

    // Center total text
    ctx.fillStyle = "#0f172a";
    ctx.font = "700 22px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(total), centerX, centerY - 6);
    ctx.fillStyle = "#64748b";
    ctx.font = "600 11px system-ui, sans-serif";
    ctx.fillText("Total", centerX, centerY + 14);

    if (legendEl) {
      legendEl.innerHTML = data.map(function (item) {
        return (
          '<div class="chart-legend-item">' +
            '<span class="legend-dot" style="background:' + item.color + ';"></span>' +
            '<span>' + item.label + ': <strong>' + item.value + '</strong></span>' +
          '</div>'
        );
      }).join("");
    }
  }

  // Render Department Bar Chart
  function renderDepartmentBarChart(appointments) {
    const container = document.getElementById("dept-bar-chart");
    if (!container) return;

    const counts = {};
    appointments.forEach(function (apt) {
      counts[apt.department] = (counts[apt.department] || 0) + 1;
    });

    const entries = Object.keys(counts)
      .map(function (dept) { return { dept: dept, count: counts[dept] }; })
      .sort(function (a, b) { return b.count - a.count; })
      .slice(0, 6);

    if (entries.length === 0) {
      container.innerHTML = '<p class="text-muted">No appointment data to chart yet.</p>';
      return;
    }

    const maxCount = Math.max.apply(null, entries.map(function (e) { return e.count; }));
    container.innerHTML = entries.map(function (entry) {
      const pct = Math.round((entry.count / maxCount) * 100);
      return (
        '<div class="bar-row">' +
          '<span>' + escapeHtml(entry.dept) + '</span>' +
          '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%;"></div></div>' +
          '<strong>' + entry.count + '</strong>' +
        '</div>'
      );
    }).join("");
  }

  /* ------------------------------------------------------------------------
     2. Appointments Management Tab
     ------------------------------------------------------------------------ */
  const aptSearchInput = document.getElementById("admin-apt-search");
  const aptStatusFilter = document.getElementById("admin-apt-status-filter");
  const aptDeptFilter = document.getElementById("admin-apt-dept-filter");

  function populateAdminDeptFilter() {
    if (!aptDeptFilter) return;
    const doctors = getData(STORAGE_KEYS.DOCTORS, []);
    const allDepts = Array.from(
      new Set(DEPARTMENTS.concat(doctors.map(function (d) { return d.specialization; })))
    ).sort();

    aptDeptFilter.innerHTML = '<option value="all">All Departments</option>';
    allDepts.forEach(function (dept) {
      const opt = document.createElement("option");
      opt.value = dept;
      opt.textContent = dept;
      aptDeptFilter.appendChild(opt);
    });
  }

  function renderAdminAppointments() {
    const container = document.getElementById("admin-appointments-table");
    const appointments = getData(STORAGE_KEYS.APPOINTMENTS, []);
    const query = (aptSearchInput ? aptSearchInput.value : "").trim().toLowerCase();
    const statusVal = aptStatusFilter ? aptStatusFilter.value : "all";
    const deptVal = aptDeptFilter ? aptDeptFilter.value : "all";

    const filtered = appointments.filter(function (apt) {
      const matchStatus = statusVal === "all" || apt.status === statusVal;
      const matchDept = deptVal === "all" || apt.department === deptVal;
      const matchQuery =
        !query ||
        apt.id.toLowerCase().includes(query) ||
        apt.patientName.toLowerCase().includes(query) ||
        apt.doctorName.toLowerCase().includes(query) ||
        apt.department.toLowerCase().includes(query);
      return matchStatus && matchDept && matchQuery;
    });

    if (filtered.length === 0) {
      container.innerHTML =
        '<div class="empty-state"><h3>No Matching Appointments</h3><p>Try clearing your search or filter criteria.</p></div>';
      return;
    }

    const rows = filtered.map(function (apt) {
      return (
        '<tr>' +
          '<td><strong>' + escapeHtml(apt.id) + '</strong></td>' +
          '<td>' + escapeHtml(apt.patientName) + '<br><span class="text-muted" style="font-size:0.8rem;">' + escapeHtml(apt.phone) + '</span></td>' +
          '<td>' + escapeHtml(apt.doctorName) + '<br><span class="text-muted" style="font-size:0.8rem;">' + escapeHtml(apt.department) + '</span></td>' +
          '<td>' + formatDate(apt.date) + '<br><span class="text-muted" style="font-size:0.8rem;">' + escapeHtml(apt.timeSlot) + '</span></td>' +
          '<td><span class="' + getStatusBadgeClass(apt.status) + '">' + escapeHtml(apt.status) + '</span></td>' +
          '<td>' +
            '<div class="table-actions">' +
              (apt.status === "Pending"
                ? '<button type="button" class="btn btn-success btn-sm apt-status-btn" data-id="' + escapeHtml(apt.id) + '" data-status="Confirmed">Confirm</button>'
                : "") +
              (apt.status === "Confirmed"
                ? '<button type="button" class="btn btn-primary btn-sm apt-status-btn" data-id="' + escapeHtml(apt.id) + '" data-status="Completed">Complete</button>'
                : "") +
              (apt.status !== "Cancelled" && apt.status !== "Completed"
                ? '<button type="button" class="btn btn-danger btn-sm apt-cancel-btn" data-id="' + escapeHtml(apt.id) + '">Cancel</button>'
                : "") +
            '</div>' +
          '</td>' +
        '</tr>'
      );
    }).join("");

    container.innerHTML =
      '<div class="table-responsive">' +
        '<table class="data-table">' +
          '<thead><tr><th>ID</th><th>Patient</th><th>Doctor & Dept</th><th>Date & Time</th><th>Status</th><th>Actions</th></tr></thead>' +
          '<tbody>' + rows + '</tbody>' +
        '</table>' +
      '</div>';

    // Bind Confirm / Complete buttons
    container.querySelectorAll(".apt-status-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        updateAppointmentStatus(btn.getAttribute("data-id"), btn.getAttribute("data-status"));
      });
    });

    // Bind Cancel button with confirmation dialog
    container.querySelectorAll(".apt-cancel-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = btn.getAttribute("data-id");
        showConfirmModal(
          "Cancel Appointment",
          "Are you sure you want to cancel appointment " + id + "?",
          function () {
            updateAppointmentStatus(id, "Cancelled");
          }
        );
      });
    });
  }

  function updateAppointmentStatus(aptId, newStatus) {
    const appointments = getData(STORAGE_KEYS.APPOINTMENTS, []);
    const target = appointments.find(function (a) { return a.id === aptId; });
    if (!target) return;

    target.status = newStatus;
    saveData(STORAGE_KEYS.APPOINTMENTS, appointments);
    renderOverviewStats();
    renderAdminAppointments();
    showToast("Appointment " + aptId + " marked as " + newStatus + ".", "success");
  }

  /* ------------------------------------------------------------------------
     3. Doctors Management Tab (Add, Edit, Delete)
     ------------------------------------------------------------------------ */
  function renderAdminDoctors() {
    const container = document.getElementById("admin-doctors-table");
    const doctors = getData(STORAGE_KEYS.DOCTORS, []);

    if (doctors.length === 0) {
      container.innerHTML =
        '<div class="empty-state"><h3>No Doctors Registered</h3><p>Click "Add New Doctor" to register your first specialist.</p></div>';
      return;
    }

    const rows = doctors.map(function (doc) {
      return (
        '<tr>' +
          '<td>' +
            '<div style="display:flex;align-items:center;gap:10px;">' +
              '<img src="' + escapeHtml(doc.image || "assets/images/doctor-default.svg") + '" alt="" style="width:40px;height:40px;border-radius:50%;object-fit:cover;border:1px solid #cbd5e1;">' +
              '<div><strong>' + escapeHtml(doc.name) + '</strong><br><span class="text-muted" style="font-size:0.78rem;">' + escapeHtml(doc.qualification || "MBBS, MD") + '</span></div>' +
            '</div>' +
          '</td>' +
          '<td>' + escapeHtml(doc.specialization) + '</td>' +
          '<td>' + doc.experience + ' yrs</td>' +
          '<td>' + formatCurrency(doc.fee) + '</td>' +
          '<td>' + escapeHtml(doc.availableDays) + '</td>' +
          '<td>' +
            '<div class="table-actions">' +
              '<button type="button" class="btn btn-outline btn-sm edit-doc-btn" data-id="' + escapeHtml(doc.id) + '">Edit</button>' +
              '<button type="button" class="btn btn-danger btn-sm delete-doc-btn" data-id="' + escapeHtml(doc.id) + '">Delete</button>' +
            '</div>' +
          '</td>' +
        '</tr>'
      );
    }).join("");

    container.innerHTML =
      '<div class="table-responsive">' +
        '<table class="data-table">' +
          '<thead><tr><th>Doctor</th><th>Specialization</th><th>Experience</th><th>Fee</th><th>Available Days</th><th>Actions</th></tr></thead>' +
          '<tbody>' + rows + '</tbody>' +
        '</table>' +
      '</div>';

    container.querySelectorAll(".edit-doc-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openDoctorModal(btn.getAttribute("data-id"));
      });
    });

    container.querySelectorAll(".delete-doc-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const docId = btn.getAttribute("data-id");
        showConfirmModal(
          "Delete Doctor",
          "Are you sure you want to remove this doctor from the hospital directory?",
          function () {
            const list = getData(STORAGE_KEYS.DOCTORS, []).filter(function (d) { return d.id !== docId; });
            saveData(STORAGE_KEYS.DOCTORS, list);
            renderOverviewStats();
            renderAdminDoctors();
            populateAdminDeptFilter();
            showToast("Doctor removed successfully.", "success");
          }
        );
      });
    });
  }

  function openDoctorModal(doctorId) {
    const modal = document.getElementById("doctor-form-modal");
    const titleEl = document.getElementById("doctor-modal-title");
    const form = document.getElementById("admin-doctor-form");
    form.reset();
    editingDoctorId = doctorId || null;

    if (editingDoctorId) {
      const doctors = getData(STORAGE_KEYS.DOCTORS, []);
      const doc = doctors.find(function (d) { return d.id === editingDoctorId; });
      if (!doc) return;
      titleEl.textContent = "Edit Doctor Details";
      document.getElementById("doc-name").value = doc.name;
      document.getElementById("doc-specialization").value = doc.specialization;
      document.getElementById("doc-qualification").value = doc.qualification || "";
      document.getElementById("doc-experience").value = doc.experience;
      document.getElementById("doc-fee").value = doc.fee;
      document.getElementById("doc-days").value = doc.availableDays;
      document.getElementById("doc-bio").value = doc.bio || "";
    } else {
      titleEl.textContent = "Add New Doctor";
    }

    modal.classList.add("open");
  }

  const addDoctorBtn = document.getElementById("add-doctor-btn");
  if (addDoctorBtn) {
    addDoctorBtn.addEventListener("click", function () {
      openDoctorModal(null);
    });
  }

  const doctorForm = document.getElementById("admin-doctor-form");
  if (doctorForm) {
    doctorForm.addEventListener("submit", function (event) {
      event.preventDefault();

      const name = document.getElementById("doc-name").value.trim();
      const specialization = document.getElementById("doc-specialization").value.trim();
      const qualification = document.getElementById("doc-qualification").value.trim();
      const experience = Number(document.getElementById("doc-experience").value);
      const fee = Number(document.getElementById("doc-fee").value);
      const availableDays = document.getElementById("doc-days").value.trim();
      const bio = document.getElementById("doc-bio").value.trim();

      if (!name || !specialization || !availableDays || experience < 0 || fee < 0) {
        showToast("Please fill in all required doctor fields.", "error");
        return;
      }

      const doctors = getData(STORAGE_KEYS.DOCTORS, []);

      if (editingDoctorId) {
        const idx = doctors.findIndex(function (d) { return d.id === editingDoctorId; });
        if (idx !== -1) {
          doctors[idx].name = name;
          doctors[idx].specialization = specialization;
          doctors[idx].qualification = qualification || "MBBS, MD";
          doctors[idx].experience = experience;
          doctors[idx].fee = fee;
          doctors[idx].availableDays = availableDays;
          doctors[idx].bio = bio;
        }
        showToast("Doctor details updated successfully.", "success");
      } else {
        const newId = "DOC-" + (101 + doctors.length + Math.floor(Math.random() * 50));
        doctors.push({
          id: newId,
          name: name,
          specialization: specialization,
          qualification: qualification || "MBBS, MD",
          experience: experience,
          fee: fee,
          availableDays: availableDays,
          image: "assets/images/doctor-default.svg",
          bio: bio || "Specialist dedicated to quality patient care."
        });
        showToast("New doctor added to the directory.", "success");
      }

      saveData(STORAGE_KEYS.DOCTORS, doctors);
      document.getElementById("doctor-form-modal").classList.remove("open");
      renderOverviewStats();
      renderAdminDoctors();
      populateAdminDeptFilter();
    });
  }

  /* ------------------------------------------------------------------------
     4. Registered Patients Tab
     ------------------------------------------------------------------------ */
  const patientSearchInput = document.getElementById("admin-patient-search");

  function renderAdminPatients() {
    const container = document.getElementById("admin-patients-table");
    const patients = getData(STORAGE_KEYS.PATIENTS, []);
    const appointments = getData(STORAGE_KEYS.APPOINTMENTS, []);
    const query = (patientSearchInput ? patientSearchInput.value : "").trim().toLowerCase();

    const filtered = patients.filter(function (p) {
      return (
        !query ||
        p.name.toLowerCase().includes(query) ||
        p.email.toLowerCase().includes(query) ||
        p.phone.includes(query) ||
        p.id.toLowerCase().includes(query)
      );
    });

    if (filtered.length === 0) {
      container.innerHTML = '<div class="empty-state"><h3>No Patients Found</h3><p>No registered patients match your search.</p></div>';
      return;
    }

    const rows = filtered.map(function (p) {
      const bookingCount = appointments.filter(function (a) {
        return a.patientId === p.id || a.email.toLowerCase() === p.email.toLowerCase();
      }).length;

      return (
        '<tr>' +
          '<td><strong>' + escapeHtml(p.id) + '</strong></td>' +
          '<td>' + escapeHtml(p.name) + '</td>' +
          '<td>' + escapeHtml(p.email) + '<br><span class="text-muted" style="font-size:0.8rem;">' + escapeHtml(p.phone) + '</span></td>' +
          '<td>' + p.age + ' yrs / ' + escapeHtml(p.gender) + '</td>' +
          '<td>' + formatDate(p.registeredAt) + '</td>' +
          '<td><strong>' + bookingCount + '</strong></td>' +
        '</tr>'
      );
    }).join("");

    container.innerHTML =
      '<div class="table-responsive">' +
        '<table class="data-table">' +
          '<thead><tr><th>Patient ID</th><th>Full Name</th><th>Contact</th><th>Age / Gender</th><th>Registered On</th><th>Appointments</th></tr></thead>' +
          '<tbody>' + rows + '</tbody>' +
        '</table>' +
      '</div>';
  }

  /* ------------------------------------------------------------------------
     5. Contact Inquiries Tab
     ------------------------------------------------------------------------ */
  function renderContactMessages() {
    const container = document.getElementById("admin-messages-table");
    if (!container) return;
    const messages = getData(STORAGE_KEYS.MESSAGES, []);

    if (messages.length === 0) {
      container.innerHTML = '<div class="empty-state"><h3>No Contact Messages</h3><p>Messages submitted via the Contact page will appear here.</p></div>';
      return;
    }

    const rows = messages.map(function (msg) {
      return (
        '<tr>' +
          '<td><strong>' + escapeHtml(msg.name) + '</strong><br><span class="text-muted" style="font-size:0.8rem;">' + escapeHtml(msg.email) + '</span></td>' +
          '<td>' + escapeHtml(msg.subject) + '</td>' +
          '<td style="max-width:320px;">' + escapeHtml(msg.message) + '</td>' +
          '<td>' + formatDate(msg.date) + '</td>' +
          '<td><button type="button" class="btn btn-danger btn-sm delete-msg-btn" data-id="' + escapeHtml(msg.id) + '">Delete</button></td>' +
        '</tr>'
      );
    }).join("");

    container.innerHTML =
      '<div class="table-responsive">' +
        '<table class="data-table">' +
          '<thead><tr><th>Sender</th><th>Subject</th><th>Message</th><th>Date</th><th>Action</th></tr></thead>' +
          '<tbody>' + rows + '</tbody>' +
        '</table>' +
      '</div>';

    container.querySelectorAll(".delete-msg-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const msgId = btn.getAttribute("data-id");
        showConfirmModal("Delete Inquiry", "Remove this contact message?", function () {
          const updated = getData(STORAGE_KEYS.MESSAGES, []).filter(function (m) { return m.id !== msgId; });
          saveData(STORAGE_KEYS.MESSAGES, updated);
          renderContactMessages();
          showToast("Message deleted.", "success");
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     Tab Switching & Event Listeners
     ------------------------------------------------------------------------ */
  document.querySelectorAll(".admin-tab-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const targetTab = btn.getAttribute("data-tab");
      document.querySelectorAll(".admin-tab-btn").forEach(function (b) { b.classList.remove("active"); });
      document.querySelectorAll(".admin-tab-panel").forEach(function (p) { p.classList.remove("active"); });

      btn.classList.add("active");
      const panel = document.getElementById("tab-" + targetTab);
      if (panel) panel.classList.add("active");
    });
  });

  if (aptSearchInput) aptSearchInput.addEventListener("input", renderAdminAppointments);
  if (aptStatusFilter) aptStatusFilter.addEventListener("change", renderAdminAppointments);
  if (aptDeptFilter) aptDeptFilter.addEventListener("change", renderAdminAppointments);
  if (patientSearchInput) patientSearchInput.addEventListener("input", renderAdminPatients);

  document.querySelectorAll("[data-close-modal]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const modalEl = document.getElementById(btn.getAttribute("data-close-modal"));
      if (modalEl) modalEl.classList.remove("open");
    });
  });

  // Initial Dashboard Render
  populateAdminDeptFilter();
  renderOverviewStats();
  renderAdminAppointments();
  renderAdminDoctors();
  renderAdminPatients();
  renderContactMessages();
}

document.addEventListener("DOMContentLoaded", initAdminDashboard);

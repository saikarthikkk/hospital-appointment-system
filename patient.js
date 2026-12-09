/* ==========================================================================
   patient.js — Patient Dashboard: Profile, KPI Stats, Cancel & Reschedule
   ========================================================================== */

function initPatientDashboard() {
  const dashboardRoot = document.getElementById("patient-dashboard-root");
  if (!dashboardRoot) return;

  const session = requirePatientAuth();
  if (!session) return;

  let activeFilter = "All";
  let rescheduleAptId = null;

  // Fetch the full patient object from LocalStorage
  function getPatientRecord() {
    const patients = getData(STORAGE_KEYS.PATIENTS, []);
    return patients.find(function (p) {
      return p.id === session.id || p.email.toLowerCase() === session.email.toLowerCase();
    });
  }

  // Fetch all appointments belonging to this patient
  function getPatientAppointments() {
    const appointments = getData(STORAGE_KEYS.APPOINTMENTS, []);
    return appointments.filter(function (apt) {
      return (
        apt.patientId === session.id ||
        apt.email.toLowerCase() === session.email.toLowerCase()
      );
    });
  }

  // Render Patient Profile Information
  function renderProfile() {
    const patient = getPatientRecord();
    if (!patient) return;

    document.getElementById("patient-welcome-name").textContent = patient.name;
    document.getElementById("profile-name").textContent = patient.name;
    document.getElementById("profile-email").textContent = patient.email;
    document.getElementById("profile-phone").textContent = patient.phone;
    document.getElementById("profile-age-gender").textContent = patient.age + " yrs • " + patient.gender;
    document.getElementById("profile-address").textContent = patient.address || "Not provided yet";
    document.getElementById("profile-id").textContent = patient.id;
  }

  // Render KPI Summary Counters
  function renderStats() {
    const list = getPatientAppointments();
    const total = list.length;
    const upcoming = list.filter(function (a) { return a.status === "Pending" || a.status === "Confirmed"; }).length;
    const completed = list.filter(function (a) { return a.status === "Completed"; }).length;
    const cancelled = list.filter(function (a) { return a.status === "Cancelled"; }).length;

    document.getElementById("stat-total").textContent = total;
    document.getElementById("stat-upcoming").textContent = upcoming;
    document.getElementById("stat-completed").textContent = completed;
    document.getElementById("stat-cancelled").textContent = cancelled;
  }

  // Render Appointments Table based on selected filter tab
  function renderAppointments() {
    const container = document.getElementById("patient-appointments-container");
    const allList = getPatientAppointments();

    const filtered = allList.filter(function (apt) {
      if (activeFilter === "All") return true;
      if (activeFilter === "Upcoming") return apt.status === "Pending" || apt.status === "Confirmed";
      return apt.status === activeFilter;
    });

    if (filtered.length === 0) {
      container.innerHTML =
        '<div class="empty-state">' +
          '<h3>No ' + escapeHtml(activeFilter) + ' Appointments</h3>' +
          '<p>You do not have any appointments in this category right now.</p>' +
          '<a href="appointment.html" class="btn btn-primary btn-sm">Book New Appointment</a>' +
        '</div>';
      return;
    }

    const rowsHtml = filtered.map(function (apt) {
      const canModify = apt.status === "Pending" || apt.status === "Confirmed";
      return (
        '<tr>' +
          '<td><strong>' + escapeHtml(apt.id) + '</strong></td>' +
          '<td>' + escapeHtml(apt.doctorName) + '<br><span class="text-muted" style="font-size:0.8rem;">' + escapeHtml(apt.department) + '</span></td>' +
          '<td>' + formatDate(apt.date) + '<br><span class="text-muted" style="font-size:0.8rem;">' + escapeHtml(apt.timeSlot) + '</span></td>' +
          '<td><span class="' + getStatusBadgeClass(apt.status) + '">' + escapeHtml(apt.status) + '</span></td>' +
          '<td>' +
            '<div class="table-actions">' +
              '<button type="button" class="btn btn-light btn-sm view-apt-btn" data-id="' + escapeHtml(apt.id) + '">Details</button>' +
              (canModify
                ? '<button type="button" class="btn btn-outline btn-sm reschedule-apt-btn" data-id="' + escapeHtml(apt.id) + '">Reschedule</button>' +
                  '<button type="button" class="btn btn-danger btn-sm cancel-apt-btn" data-id="' + escapeHtml(apt.id) + '">Cancel</button>'
                : "") +
            '</div>' +
          '</td>' +
        '</tr>'
      );
    }).join("");

    container.innerHTML =
      '<div class="table-responsive">' +
        '<table class="data-table">' +
          '<thead><tr><th>Appointment ID</th><th>Doctor & Dept</th><th>Date & Time</th><th>Status</th><th>Actions</th></tr></thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table>' +
      '</div>';

    // Bind row action buttons
    container.querySelectorAll(".view-apt-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openDetailsModal(btn.getAttribute("data-id"));
      });
    });

    container.querySelectorAll(".reschedule-apt-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openRescheduleModal(btn.getAttribute("data-id"));
      });
    });

    container.querySelectorAll(".cancel-apt-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        confirmCancelAppointment(btn.getAttribute("data-id"));
      });
    });
  }

  // View Appointment Details Modal
  function openDetailsModal(aptId) {
    const appointments = getData(STORAGE_KEYS.APPOINTMENTS, []);
    const apt = appointments.find(function (a) { return a.id === aptId; });
    if (!apt) return;

    const body = document.getElementById("apt-detail-body");
    body.innerHTML =
      '<div class="summary-grid" style="margin-top:0;">' +
        '<div class="summary-item"><span>Appointment ID</span><strong>' + escapeHtml(apt.id) + '</strong></div>' +
        '<div class="summary-item"><span>Status</span><strong><span class="' + getStatusBadgeClass(apt.status) + '">' + escapeHtml(apt.status) + '</span></strong></div>' +
        '<div class="summary-item"><span>Doctor</span><strong>' + escapeHtml(apt.doctorName) + '</strong></div>' +
        '<div class="summary-item"><span>Department</span><strong>' + escapeHtml(apt.department) + '</strong></div>' +
        '<div class="summary-item"><span>Date</span><strong>' + formatDate(apt.date) + '</strong></div>' +
        '<div class="summary-item"><span>Time Slot</span><strong>' + escapeHtml(apt.timeSlot) + '</strong></div>' +
      '</div>' +
      '<div><strong>Reason for Visit:</strong><p class="text-muted mt-1">' + escapeHtml(apt.reason) + '</p></div>';

    document.getElementById("apt-detail-modal").classList.add("open");
  }

  // Cancel Appointment with Confirmation Dialog
  function confirmCancelAppointment(aptId) {
    showConfirmModal(
      "Cancel Appointment",
      "Are you sure you want to cancel appointment " + aptId + "? This action cannot be undone.",
      function () {
        const appointments = getData(STORAGE_KEYS.APPOINTMENTS, []);
        const target = appointments.find(function (a) { return a.id === aptId; });
        if (target) {
          target.status = "Cancelled";
          saveData(STORAGE_KEYS.APPOINTMENTS, appointments);
          renderStats();
          renderAppointments();
          showToast("Appointment " + aptId + " has been cancelled.", "success");
        }
      }
    );
  }

  // Reschedule Appointment Modal
  function openRescheduleModal(aptId) {
    const appointments = getData(STORAGE_KEYS.APPOINTMENTS, []);
    const apt = appointments.find(function (a) { return a.id === aptId; });
    if (!apt) return;

    rescheduleAptId = aptId;
    const dateInput = document.getElementById("reschedule-date");
    const slotSelect = document.getElementById("reschedule-slot");

    dateInput.setAttribute("min", getTodayISO());
    dateInput.value = apt.date >= getTodayISO() ? apt.date : getTodayISO();

    function populateRescheduleSlots() {
      const chosenDate = dateInput.value;
      const allApts = getData(STORAGE_KEYS.APPOINTMENTS, []);

      slotSelect.innerHTML = '<option value="">-- Select Time Slot --</option>';
      TIME_SLOTS.forEach(function (slot) {
        const isTaken = allApts.some(function (other) {
          return (
            other.id !== apt.id &&
            other.doctorId === apt.doctorId &&
            other.date === chosenDate &&
            other.timeSlot === slot &&
            other.status !== "Cancelled"
          );
        });
        const opt = document.createElement("option");
        opt.value = slot;
        opt.textContent = isTaken ? slot + " (Booked)" : slot;
        opt.disabled = isTaken;
        slotSelect.appendChild(opt);
      });
    }

    dateInput.onchange = populateRescheduleSlots;
    populateRescheduleSlots();
    document.getElementById("reschedule-info").textContent =
      "Rescheduling " + apt.id + " with " + apt.doctorName + " (" + apt.department + ")";
    document.getElementById("reschedule-modal").classList.add("open");
  }

  // Handle Reschedule Form Submit
  const rescheduleForm = document.getElementById("reschedule-form");
  if (rescheduleForm) {
    rescheduleForm.addEventListener("submit", function (event) {
      event.preventDefault();
      const newDate = document.getElementById("reschedule-date").value;
      const newSlot = document.getElementById("reschedule-slot").value;

      if (!newDate || newDate < getTodayISO()) {
        showToast("Please select today or a future date.", "error");
        return;
      }
      if (!newSlot) {
        showToast("Please select an available time slot.", "error");
        return;
      }

      const appointments = getData(STORAGE_KEYS.APPOINTMENTS, []);
      const target = appointments.find(function (a) { return a.id === rescheduleAptId; });
      if (!target) return;

      target.date = newDate;
      target.timeSlot = newSlot;
      target.status = "Pending";
      saveData(STORAGE_KEYS.APPOINTMENTS, appointments);

      document.getElementById("reschedule-modal").classList.remove("open");
      renderStats();
      renderAppointments();
      showToast("Appointment rescheduled to " + formatDate(newDate) + " at " + newSlot + ".", "success");
    });
  }

  // Update Profile Modal
  const openEditProfileBtn = document.getElementById("open-edit-profile-btn");
  const editProfileModal = document.getElementById("edit-profile-modal");
  const editProfileForm = document.getElementById("edit-profile-form");

  if (openEditProfileBtn) {
    openEditProfileBtn.addEventListener("click", function () {
      const patient = getPatientRecord();
      if (!patient) return;
      document.getElementById("edit-prof-name").value = patient.name;
      document.getElementById("edit-prof-phone").value = patient.phone;
      document.getElementById("edit-prof-age").value = patient.age;
      document.getElementById("edit-prof-gender").value = patient.gender;
      document.getElementById("edit-prof-address").value = patient.address || "";
      editProfileModal.classList.add("open");
    });
  }

  if (editProfileForm) {
    editProfileForm.addEventListener("submit", function (event) {
      event.preventDefault();
      const name = document.getElementById("edit-prof-name").value.trim();
      const phone = document.getElementById("edit-prof-phone").value.trim();
      const age = Number(document.getElementById("edit-prof-age").value);
      const gender = document.getElementById("edit-prof-gender").value;
      const address = document.getElementById("edit-prof-address").value.trim();

      if (name.length < 2 || !isValidPhone(phone) || !age || age < 1 || age > 120) {
        showToast("Please provide valid profile details (10-digit phone and valid age).", "error");
        return;
      }

      const patients = getData(STORAGE_KEYS.PATIENTS, []);
      const idx = patients.findIndex(function (p) { return p.id === session.id; });
      if (idx !== -1) {
        patients[idx].name = name;
        patients[idx].phone = phone.replace(/\D/g, "");
        patients[idx].age = age;
        patients[idx].gender = gender;
        patients[idx].address = address;
        saveData(STORAGE_KEYS.PATIENTS, patients);

        // Keep active session name in sync
        session.name = name;
        setCurrentUser(session);

        editProfileModal.classList.remove("open");
        renderProfile();
        showToast("Profile updated successfully!", "success");
      }
    });
  }

  // Filter Tabs
  document.querySelectorAll(".patient-filter-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll(".patient-filter-btn").forEach(function (b) {
        b.classList.remove("active");
      });
      btn.classList.add("active");
      activeFilter = btn.getAttribute("data-filter");
      renderAppointments();
    });
  });

  // Bind Modal Close Buttons
  document.querySelectorAll("[data-close-modal]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const targetId = btn.getAttribute("data-close-modal");
      const modalEl = document.getElementById(targetId);
      if (modalEl) modalEl.classList.remove("open");
    });
  });

  renderProfile();
  renderStats();
  renderAppointments();
}

document.addEventListener("DOMContentLoaded", initPatientDashboard);

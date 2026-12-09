/* ==========================================================================
   appointments.js — Appointment Booking Form, Slot Availability & Confirmation
   ========================================================================== */

function initAppointmentPage() {
  const form = document.getElementById("appointment-form");
  if (!form) return;

  const deptSelect = document.getElementById("apt-department");
  const doctorSelect = document.getElementById("apt-doctor");
  const dateInput = document.getElementById("apt-date");
  const slotGrid = document.getElementById("time-slot-grid");
  const selectedSlotInput = document.getElementById("apt-time-slot");
  const formWrapper = document.getElementById("booking-form-wrapper");
  const confirmationWrapper = document.getElementById("booking-confirmation-wrapper");
  const bookAnotherBtn = document.getElementById("book-another-btn");

  // Prevent past date selection in the native date picker
  const todayISO = getTodayISO();
  dateInput.setAttribute("min", todayISO);
  dateInput.value = todayISO;

  // Populate department dropdown
  function populateDepartments() {
    const doctors = getData(STORAGE_KEYS.DOCTORS, []);
    const uniqueDepts = Array.from(
      new Set(DEPARTMENTS.concat(doctors.map(function (d) { return d.specialization; })))
    ).sort();

    deptSelect.innerHTML = '<option value="">-- Select Department --</option>';
    uniqueDepts.forEach(function (dept) {
      const opt = document.createElement("option");
      opt.value = dept;
      opt.textContent = dept;
      deptSelect.appendChild(opt);
    });
  }

  // Populate doctor dropdown (optionally filtered by selected department)
  function populateDoctors(filterDept) {
    const doctors = getData(STORAGE_KEYS.DOCTORS, []);
    const matching = filterDept
      ? doctors.filter(function (d) { return d.specialization === filterDept; })
      : doctors;

    const previousValue = doctorSelect.value;
    doctorSelect.innerHTML = '<option value="">-- Select Doctor --</option>';

    matching.forEach(function (doc) {
      const opt = document.createElement("option");
      opt.value = doc.id;
      opt.textContent = doc.name + " (" + doc.specialization + " — " + formatCurrency(doc.fee) + ")";
      doctorSelect.appendChild(opt);
    });

    if (previousValue && matching.some(function (d) { return d.id === previousValue; })) {
      doctorSelect.value = previousValue;
    }
  }

  // Check whether a specific doctor + date + slot is already booked
  function isSlotBooked(doctorId, dateStr, slot) {
    const appointments = getData(STORAGE_KEYS.APPOINTMENTS, []);
    return appointments.some(function (apt) {
      return (
        apt.doctorId === doctorId &&
        apt.date === dateStr &&
        apt.timeSlot === slot &&
        apt.status !== "Cancelled"
      );
    });
  }

  // Render interactive time slot buttons
  function renderTimeSlots() {
    const doctorId = doctorSelect.value;
    const dateStr = dateInput.value;
    selectedSlotInput.value = "";

    if (!doctorId || !dateStr) {
      slotGrid.innerHTML = '<p class="text-muted" style="grid-column:1 / -1;font-size:0.9rem;">Select a doctor and appointment date to view available time slots.</p>';
      return;
    }

    slotGrid.innerHTML = "";
    TIME_SLOTS.forEach(function (slot) {
      const booked = isSlotBooked(doctorId, dateStr, slot);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "slot-btn";
      btn.textContent = slot;
      btn.disabled = booked;
      btn.title = booked ? "Already booked" : "Click to select " + slot;

      if (!booked) {
        btn.addEventListener("click", function () {
          slotGrid.querySelectorAll(".slot-btn").forEach(function (b) {
            b.classList.remove("selected");
          });
          btn.classList.add("selected");
          selectedSlotInput.value = slot;
          setBookingError("err-apt-slot", "");
        });
      }
      slotGrid.appendChild(btn);
    });
  }

  function setBookingError(errorId, message, inputId) {
    const errEl = document.getElementById(errorId);
    if (errEl) errEl.textContent = message || "";
    if (inputId) {
      const inputEl = document.getElementById(inputId);
      if (inputEl) {
        if (message) inputEl.classList.add("is-invalid");
        else inputEl.classList.remove("is-invalid");
      }
    }
  }

  // Generate a unique Appointment ID e.g. APT-2026-1007
  function generateAppointmentId() {
    const year = new Date().getFullYear();
    const appointments = getData(STORAGE_KEYS.APPOINTMENTS, []);
    let nextNum = 1001 + appointments.length;
    let candidate = "APT-" + year + "-" + nextNum;

    while (appointments.some(function (a) { return a.id === candidate; })) {
      nextNum += 1;
      candidate = "APT-" + year + "-" + nextNum;
    }
    return candidate;
  }

  // Pre-fill patient fields if a patient is logged in
  function prefillLoggedInPatient() {
    const session = getCurrentUser();
    if (!session || session.role !== "patient") return;

    const patients = getData(STORAGE_KEYS.PATIENTS, []);
    const patient = patients.find(function (p) { return p.id === session.id; });
    if (!patient) return;

    document.getElementById("apt-name").value = patient.name || "";
    document.getElementById("apt-email").value = patient.email || "";
    document.getElementById("apt-phone").value = patient.phone || "";
    document.getElementById("apt-age").value = patient.age || "";
    document.getElementById("apt-gender").value = patient.gender || "";
  }

  // Sync department <-> doctor selection
  deptSelect.addEventListener("change", function () {
    populateDoctors(deptSelect.value);
    renderTimeSlots();
  });

  doctorSelect.addEventListener("change", function () {
    const doctors = getData(STORAGE_KEYS.DOCTORS, []);
    const selectedDoc = doctors.find(function (d) { return d.id === doctorSelect.value; });
    if (selectedDoc && deptSelect.value !== selectedDoc.specialization) {
      deptSelect.value = selectedDoc.specialization;
    }
    renderTimeSlots();
  });

  dateInput.addEventListener("change", renderTimeSlots);

  // Handle Booking Form Submission
  form.addEventListener("submit", function (event) {
    event.preventDefault();

    const patientName = document.getElementById("apt-name").value.trim();
    const email = document.getElementById("apt-email").value.trim().toLowerCase();
    const phone = document.getElementById("apt-phone").value.trim();
    const age = Number(document.getElementById("apt-age").value);
    const gender = document.getElementById("apt-gender").value;
    const department = deptSelect.value;
    const doctorId = doctorSelect.value;
    const dateStr = dateInput.value;
    const timeSlot = selectedSlotInput.value;
    const reason = document.getElementById("apt-reason").value.trim();

    let isValid = true;

    if (patientName.length < 2) {
      setBookingError("err-apt-name", "Please enter patient full name.", "apt-name");
      isValid = false;
    } else {
      setBookingError("err-apt-name", "", "apt-name");
    }

    if (!isValidEmail(email)) {
      setBookingError("err-apt-email", "Please enter a valid email address.", "apt-email");
      isValid = false;
    } else {
      setBookingError("err-apt-email", "", "apt-email");
    }

    if (!isValidPhone(phone)) {
      setBookingError("err-apt-phone", "Please enter a valid 10-digit phone number.", "apt-phone");
      isValid = false;
    } else {
      setBookingError("err-apt-phone", "", "apt-phone");
    }

    if (!age || age < 1 || age > 120) {
      setBookingError("err-apt-age", "Enter a valid age (1–120).", "apt-age");
      isValid = false;
    } else {
      setBookingError("err-apt-age", "", "apt-age");
    }

    if (!gender) {
      setBookingError("err-apt-gender", "Select gender.", "apt-gender");
      isValid = false;
    } else {
      setBookingError("err-apt-gender", "", "apt-gender");
    }

    if (!department) {
      setBookingError("err-apt-department", "Select a department.", "apt-department");
      isValid = false;
    } else {
      setBookingError("err-apt-department", "", "apt-department");
    }

    if (!doctorId) {
      setBookingError("err-apt-doctor", "Select a doctor.", "apt-doctor");
      isValid = false;
    } else {
      setBookingError("err-apt-doctor", "", "apt-doctor");
    }

    if (!dateStr || dateStr < getTodayISO()) {
      setBookingError("err-apt-date", "Appointment date cannot be in the past.", "apt-date");
      isValid = false;
    } else {
      setBookingError("err-apt-date", "", "apt-date");
    }

    if (!timeSlot) {
      setBookingError("err-apt-slot", "Please choose an available time slot.");
      isValid = false;
    } else {
      setBookingError("err-apt-slot", "");
    }

    if (reason.length < 5) {
      setBookingError("err-apt-reason", "Please briefly describe the reason for your visit.", "apt-reason");
      isValid = false;
    } else {
      setBookingError("err-apt-reason", "", "apt-reason");
    }

    if (!isValid) {
      showToast("Please complete all required fields correctly.", "error");
      return;
    }

    // Final duplicate booking safeguard
    if (isSlotBooked(doctorId, dateStr, timeSlot)) {
      showToast("This time slot was just booked. Please select another slot.", "error");
      renderTimeSlots();
      return;
    }

    const doctors = getData(STORAGE_KEYS.DOCTORS, []);
    const selectedDoctor = doctors.find(function (d) { return d.id === doctorId; });
    const session = getCurrentUser();

    const newAppointment = {
      id: generateAppointmentId(),
      patientId: session && session.role === "patient" ? session.id : "GUEST",
      patientName: patientName,
      email: email,
      phone: phone.replace(/\D/g, ""),
      age: age,
      gender: gender,
      doctorId: doctorId,
      doctorName: selectedDoctor ? selectedDoctor.name : "Doctor",
      department: department,
      date: dateStr,
      timeSlot: timeSlot,
      reason: reason,
      status: "Pending",
      createdAt: getTodayISO()
    };

    showLoading(function () {
      const appointments = getData(STORAGE_KEYS.APPOINTMENTS, []);
      appointments.unshift(newAppointment);
      saveData(STORAGE_KEYS.APPOINTMENTS, appointments);

      showConfirmation(newAppointment, selectedDoctor);
      showToast("Appointment booked successfully! ID: " + newAppointment.id, "success");
    });
  });

  function showConfirmation(apt, doctor) {
    formWrapper.classList.add("hidden");
    confirmationWrapper.classList.remove("hidden");

    document.getElementById("conf-id").textContent = apt.id;
    document.getElementById("conf-patient").textContent = apt.patientName;
    document.getElementById("conf-doctor").textContent = apt.doctorName;
    document.getElementById("conf-department").textContent = apt.department;
    document.getElementById("conf-date").textContent = formatDate(apt.date);
    document.getElementById("conf-time").textContent = apt.timeSlot;
    document.getElementById("conf-fee").textContent = doctor ? formatCurrency(doctor.fee) : "-";
    document.getElementById("conf-status").textContent = apt.status;

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (bookAnotherBtn) {
    bookAnotherBtn.addEventListener("click", function () {
      form.reset();
      dateInput.value = getTodayISO();
      populateDoctors("");
      prefillLoggedInPatient();
      renderTimeSlots();
      confirmationWrapper.classList.add("hidden");
      formWrapper.classList.remove("hidden");
    });
  }

  // Initial setup
  populateDepartments();
  populateDoctors("");
  prefillLoggedInPatient();

  // Check if a doctorId was passed in URL e.g. appointment.html?doctorId=DOC-101
  const urlParams = new URLSearchParams(window.location.search);
  const preDoctorId = urlParams.get("doctorId");
  if (preDoctorId) {
    const doctors = getData(STORAGE_KEYS.DOCTORS, []);
    const matched = doctors.find(function (d) { return d.id === preDoctorId; });
    if (matched) {
      deptSelect.value = matched.specialization;
      populateDoctors(matched.specialization);
      doctorSelect.value = matched.id;
    }
  }

  renderTimeSlots();
}

document.addEventListener("DOMContentLoaded", initAppointmentPage);

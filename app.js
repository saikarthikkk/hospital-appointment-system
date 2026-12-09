/* ==========================================================================
   app.js — Core Utilities, LocalStorage Data Seeding, Navigation & UI Helpers
   Shared across every page of MedCare Hospital Appointment Management System
   ========================================================================== */

// Centralized LocalStorage keys
const STORAGE_KEYS = {
  DOCTORS: "medcare_doctors",
  PATIENTS: "medcare_patients",
  APPOINTMENTS: "medcare_appointments",
  SESSION: "medcare_session",
  ADMIN: "medcare_admin",
  MESSAGES: "medcare_messages"
};

// Standard daily consultation time slots
const TIME_SLOTS = [
  "09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM",
  "11:00 AM", "11:30 AM", "02:00 PM", "02:30 PM",
  "03:00 PM", "03:30 PM", "04:00 PM", "04:30 PM"
];

// Supported hospital departments
const DEPARTMENTS = [
  "Cardiology",
  "Dermatology",
  "Neurology",
  "Orthopedics",
  "Pediatrics",
  "Dentistry",
  "General Medicine",
  "Ophthalmology"
];

/* --------------------------------------------------------------------------
   LocalStorage Helper Functions
   -------------------------------------------------------------------------- */

// Retrieve and parse JSON data from LocalStorage
function getData(key, fallbackValue) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : (fallbackValue !== undefined ? fallbackValue : []);
  } catch (error) {
    console.error("Error reading LocalStorage key:", key, error);
    return fallbackValue !== undefined ? fallbackValue : [];
  }
}

// Convert data to JSON string and save into LocalStorage
function saveData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// Return today's date in YYYY-MM-DD format (local timezone)
function getTodayISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

// Return a future or past date relative to today (in YYYY-MM-DD format)
function getOffsetDateISO(daysOffset) {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

/* --------------------------------------------------------------------------
   Initial Sample Data Seeding (Runs only once on first browser load)
   -------------------------------------------------------------------------- */
function seedInitialData() {
  // 1. Seed Admin Demonstration Credentials
  if (!localStorage.getItem(STORAGE_KEYS.ADMIN)) {
    saveData(STORAGE_KEYS.ADMIN, {
      id: "ADM-001",
      name: "Hospital Administrator",
      email: "admin@medcare.com",
      password: "admin123",
      role: "admin"
    });
  }

  // 2. Seed 8 Sample Doctors across 8 Departments
  if (!localStorage.getItem(STORAGE_KEYS.DOCTORS)) {
    const sampleDoctors = [
      {
        id: "DOC-101",
        name: "Dr. Aarav Sharma",
        specialization: "Cardiology",
        qualification: "MD, DM (Cardiology)",
        experience: 14,
        fee: 800,
        availableDays: "Mon, Tue, Wed, Fri",
        image: "assets/images/doctor-1.svg",
        bio: "Senior interventional cardiologist specializing in preventive heart care, echocardiography, and hypertension management."
      },
      {
        id: "DOC-102",
        name: "Dr. Priya Nair",
        specialization: "Dermatology",
        qualification: "MBBS, MD (Dermatology)",
        experience: 9,
        fee: 600,
        availableDays: "Mon, Wed, Thu, Sat",
        image: "assets/images/doctor-2.svg",
        bio: "Board-certified dermatologist experienced in clinical dermatology, allergy testing, and modern skin rejuvenation treatments."
      },
      {
        id: "DOC-103",
        name: "Dr. Rajesh Kulkarni",
        specialization: "Neurology",
        qualification: "MD, DM (Neurology)",
        experience: 16,
        fee: 900,
        availableDays: "Tue, Wed, Thu, Fri",
        image: "assets/images/doctor-3.svg",
        bio: "Specialist in migraine care, stroke rehabilitation, epilepsy management, and neuromuscular diagnostics."
      },
      {
        id: "DOC-104",
        name: "Dr. Vikram Singh",
        specialization: "Orthopedics",
        qualification: "MBBS, MS (Orthopedics)",
        experience: 12,
        fee: 750,
        availableDays: "Mon, Tue, Thu, Sat",
        image: "assets/images/doctor-4.svg",
        bio: "Orthopedic and sports-injury surgeon focused on joint preservation, arthroscopy, and fracture recovery."
      },
      {
        id: "DOC-105",
        name: "Dr. Ananya Verma",
        specialization: "Pediatrics",
        qualification: "MBBS, MD (Pediatrics)",
        experience: 10,
        fee: 550,
        availableDays: "Mon, Tue, Wed, Thu, Sat",
        image: "assets/images/doctor-5.svg",
        bio: "Compassionate pediatrician providing newborn care, immunization guidance, nutrition counseling, and child wellness checks."
      },
      {
        id: "DOC-106",
        name: "Dr. Meera Deshmukh",
        specialization: "Dentistry",
        qualification: "BDS, MDS (Prosthodontics)",
        experience: 8,
        fee: 500,
        availableDays: "Tue, Wed, Fri, Sat",
        image: "assets/images/doctor-6.svg",
        bio: "Dental specialist skilled in painless root canals, dental implants, preventive oral care, and cosmetic dentistry."
      },
      {
        id: "DOC-107",
        name: "Dr. Siddharth Rao",
        specialization: "General Medicine",
        qualification: "MBBS, MD (Internal Medicine)",
        experience: 15,
        fee: 450,
        availableDays: "Mon, Tue, Wed, Thu, Fri, Sat",
        image: "assets/images/doctor-7.svg",
        bio: "Experienced internal medicine physician handling diabetes, thyroid disorders, seasonal fevers, and preventive health checkups."
      },
      {
        id: "DOC-108",
        name: "Dr. Kavita Joshi",
        specialization: "Ophthalmology",
        qualification: "MBBS, MS (Ophthalmology)",
        experience: 11,
        fee: 650,
        availableDays: "Mon, Wed, Fri, Sat",
        image: "assets/images/doctor-8.svg",
        bio: "Eye care specialist focusing on cataract surgery, glaucoma screening, pediatric vision care, and digital eye strain."
      }
    ];
    saveData(STORAGE_KEYS.DOCTORS, sampleDoctors);
  }

  // 3. Seed Sample Registered Patients (including demo account)
  if (!localStorage.getItem(STORAGE_KEYS.PATIENTS)) {
    const samplePatients = [
      {
        id: "PAT-1001",
        name: "Rohan Mehta",
        email: "patient@medcare.com",
        phone: "9876543210",
        age: 28,
        gender: "Male",
        password: "patient123",
        address: "42 Rajpur Road, Dehradun",
        registeredAt: getOffsetDateISO(-30)
      },
      {
        id: "PAT-1002",
        name: "Sneha Kapoor",
        email: "sneha.kapoor@example.com",
        phone: "9812345678",
        age: 34,
        gender: "Female",
        password: "password123",
        address: "18 Vasant Vihar, Dehradun",
        registeredAt: getOffsetDateISO(-18)
      },
      {
        id: "PAT-1003",
        name: "Arjun Rawat",
        email: "arjun.rawat@example.com",
        phone: "9765432109",
        age: 45,
        gender: "Male",
        password: "password123",
        address: "75 GMS Road, Dehradun",
        registeredAt: getOffsetDateISO(-10)
      }
    ];
    saveData(STORAGE_KEYS.PATIENTS, samplePatients);
  }

  // 4. Seed Sample Appointments across all statuses
  if (!localStorage.getItem(STORAGE_KEYS.APPOINTMENTS)) {
    const sampleAppointments = [
      {
        id: "APT-2026-1001",
        patientId: "PAT-1001",
        patientName: "Rohan Mehta",
        email: "patient@medcare.com",
        phone: "9876543210",
        age: 28,
        gender: "Male",
        doctorId: "DOC-101",
        doctorName: "Dr. Aarav Sharma",
        department: "Cardiology",
        date: getOffsetDateISO(2),
        timeSlot: "10:00 AM",
        reason: "Annual heart health checkup and ECG review.",
        status: "Confirmed",
        createdAt: getOffsetDateISO(-2)
      },
      {
        id: "APT-2026-1002",
        patientId: "PAT-1001",
        patientName: "Rohan Mehta",
        email: "patient@medcare.com",
        phone: "9876543210",
        age: 28,
        gender: "Male",
        doctorId: "DOC-107",
        doctorName: "Dr. Siddharth Rao",
        department: "General Medicine",
        date: getOffsetDateISO(5),
        timeSlot: "11:00 AM",
        reason: "Routine blood sugar and vitamin screening follow-up.",
        status: "Pending",
        createdAt: getOffsetDateISO(-1)
      },
      {
        id: "APT-2026-1003",
        patientId: "PAT-1001",
        patientName: "Rohan Mehta",
        email: "patient@medcare.com",
        phone: "9876543210",
        age: 28,
        gender: "Male",
        doctorId: "DOC-106",
        doctorName: "Dr. Meera Deshmukh",
        department: "Dentistry",
        date: getOffsetDateISO(-7),
        timeSlot: "02:30 PM",
        reason: "Dental scaling and routine oral examination.",
        status: "Completed",
        createdAt: getOffsetDateISO(-12)
      },
      {
        id: "APT-2026-1004",
        patientId: "PAT-1002",
        patientName: "Sneha Kapoor",
        email: "sneha.kapoor@example.com",
        phone: "9812345678",
        age: 34,
        gender: "Female",
        doctorId: "DOC-102",
        doctorName: "Dr. Priya Nair",
        department: "Dermatology",
        date: getOffsetDateISO(3),
        timeSlot: "03:00 PM",
        reason: "Skin allergy consultation.",
        status: "Pending",
        createdAt: getOffsetDateISO(-1)
      },
      {
        id: "APT-2026-1005",
        patientId: "PAT-1003",
        patientName: "Arjun Rawat",
        email: "arjun.rawat@example.com",
        phone: "9765432109",
        age: 45,
        gender: "Male",
        doctorId: "DOC-104",
        doctorName: "Dr. Vikram Singh",
        department: "Orthopedics",
        date: getOffsetDateISO(4),
        timeSlot: "09:30 AM",
        reason: "Knee pain evaluation after morning jog.",
        status: "Confirmed",
        createdAt: getOffsetDateISO(-3)
      },
      {
        id: "APT-2026-1006",
        patientId: "PAT-1001",
        patientName: "Rohan Mehta",
        email: "patient@medcare.com",
        phone: "9876543210",
        age: 28,
        gender: "Male",
        doctorId: "DOC-108",
        doctorName: "Dr. Kavita Joshi",
        department: "Ophthalmology",
        date: getOffsetDateISO(-3),
        timeSlot: "04:00 PM",
        reason: "Eye power checkup (cancelled due to travel).",
        status: "Cancelled",
        createdAt: getOffsetDateISO(-8)
      }
    ];
    saveData(STORAGE_KEYS.APPOINTMENTS, sampleAppointments);
  }

  // 5. Seed Empty Messages Array
  if (!localStorage.getItem(STORAGE_KEYS.MESSAGES)) {
    saveData(STORAGE_KEYS.MESSAGES, [
      {
        id: "MSG-101",
        name: "Neha Bisht",
        email: "neha.bisht@example.com",
        phone: "9897123456",
        subject: "Health Checkup Package",
        message: "Could you share the timings for the full-body preventive checkup package?",
        date: getOffsetDateISO(-1)
      }
    ]);
  }
}

/* --------------------------------------------------------------------------
   Session Management Helpers
   -------------------------------------------------------------------------- */
function getCurrentUser() {
  return getData(STORAGE_KEYS.SESSION, null);
}

function setCurrentUser(userObj) {
  saveData(STORAGE_KEYS.SESSION, userObj);
}

function logoutUser() {
  localStorage.removeItem(STORAGE_KEYS.SESSION);
  showToast("You have been logged out successfully.", "success");
  setTimeout(function () {
    window.location.href = "index.html";
  }, 600);
}

/* --------------------------------------------------------------------------
   Validation & Formatting Utilities
   -------------------------------------------------------------------------- */
function isValidEmail(email) {
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailPattern.test(String(email).trim());
}

function isValidPhone(phone) {
  const digitsOnly = String(phone).replace(/\D/g, "");
  return digitsOnly.length === 10;
}

function formatDate(isoDate) {
  if (!isoDate) return "-";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return dateObj.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function formatCurrency(amount) {
  return "₹" + Number(amount || 0).toLocaleString("en-IN");
}

// Escape HTML special characters to prevent XSS when injecting user text
function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Return the CSS badge class for an appointment status
function getStatusBadgeClass(status) {
  const normalized = String(status || "").toLowerCase();
  if (normalized === "confirmed") return "badge badge-confirmed";
  if (normalized === "completed") return "badge badge-completed";
  if (normalized === "cancelled") return "badge badge-cancelled";
  return "badge badge-pending";
}

/* --------------------------------------------------------------------------
   Global UI Components: Toast, Loading Overlay, Confirmation Modal
   -------------------------------------------------------------------------- */
function showToast(message, type) {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.className = "toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  const variant = type || "info";
  toast.className = "toast toast-" + variant;
  toast.innerHTML =
    "<span>" + escapeHtml(message) + "</span>" +
    '<button type="button" class="modal-close" aria-label="Close" style="font-size:1.1rem;padding:0 4px;">&times;</button>';

  toast.querySelector("button").addEventListener("click", function () {
    toast.remove();
  });

  container.appendChild(toast);

  setTimeout(function () {
    if (toast.parentNode) {
      toast.remove();
    }
  }, 3800);
}

function showLoading(callback, durationMs) {
  let overlay = document.getElementById("loading-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "loading-overlay";
    overlay.className = "loading-overlay";
    overlay.innerHTML = '<div class="spinner"></div><p style="font-weight:600;color:#0f4c81;">Processing...</p>';
    document.body.appendChild(overlay);
  }
  overlay.classList.add("active");
  setTimeout(function () {
    overlay.classList.remove("active");
    if (typeof callback === "function") {
      callback();
    }
  }, durationMs || 350);
}

function showConfirmModal(title, message, onConfirm) {
  let modal = document.getElementById("global-confirm-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "global-confirm-modal";
    modal.className = "modal-backdrop";
    modal.innerHTML =
      '<div class="modal-box" style="max-width:440px;">' +
        '<div class="modal-header">' +
          '<h3 id="confirm-modal-title">Confirm Action</h3>' +
          '<button type="button" class="modal-close" id="confirm-modal-close">&times;</button>' +
        '</div>' +
        '<div class="modal-body">' +
          '<p id="confirm-modal-message"></p>' +
        '</div>' +
        '<div class="modal-footer">' +
          '<button type="button" class="btn btn-light btn-sm" id="confirm-modal-cancel">Cancel</button>' +
          '<button type="button" class="btn btn-danger btn-sm" id="confirm-modal-ok">Yes, Proceed</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);
  }

  document.getElementById("confirm-modal-title").textContent = title;
  document.getElementById("confirm-modal-message").textContent = message;
  modal.classList.add("open");

  function closeModal() {
    modal.classList.remove("open");
  }

  const closeBtn = document.getElementById("confirm-modal-close");
  const cancelBtn = document.getElementById("confirm-modal-cancel");
  const okBtn = document.getElementById("confirm-modal-ok");

  // Clone buttons to clear any previous click listeners
  const newOkBtn = okBtn.cloneNode(true);
  okBtn.parentNode.replaceChild(newOkBtn, okBtn);

  closeBtn.onclick = closeModal;
  cancelBtn.onclick = closeModal;
  newOkBtn.onclick = function () {
    closeModal();
    if (typeof onConfirm === "function") {
      onConfirm();
    }
  };
}

/* --------------------------------------------------------------------------
   Navigation Initialization (Auth State + Active Link + Mobile Menu)
   -------------------------------------------------------------------------- */
function initNavigation() {
  const navToggle = document.getElementById("nav-toggle");
  const navMenu = document.getElementById("nav-menu");
  const navActions = document.getElementById("nav-actions");

  if (navToggle && navMenu) {
    navToggle.addEventListener("click", function () {
      navMenu.classList.toggle("open");
    });
  }

  // Highlight active navigation link based on current filename
  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  const navLinks = document.querySelectorAll(".nav-links a");
  navLinks.forEach(function (link) {
    const href = link.getAttribute("href") || "";
    const hrefPage = href.split("#")[0];
    if (hrefPage === currentPage) {
      link.classList.add("active");
    }
  });

  // Update right-side auth buttons based on LocalStorage session
  if (navActions) {
    const user = getCurrentUser();
    if (user) {
      const dashboardHref = user.role === "admin" ? "admin-dashboard.html" : "patient-dashboard.html";
      const dashboardLabel = user.role === "admin" ? "Admin Panel" : "My Dashboard";
      navActions.innerHTML =
        '<a href="' + dashboardHref + '" class="btn btn-outline btn-sm">' + dashboardLabel + '</a>' +
        '<button type="button" id="nav-logout-btn" class="btn btn-danger btn-sm">Logout</button>';

      const logoutBtn = document.getElementById("nav-logout-btn");
      if (logoutBtn) {
        logoutBtn.addEventListener("click", logoutUser);
      }
    } else {
      navActions.innerHTML =
        '<a href="login.html" class="btn btn-outline btn-sm">Login</a>' +
        '<a href="appointment.html" class="btn btn-primary btn-sm">Book Appointment</a>';
    }
  }
}

/* --------------------------------------------------------------------------
   Home Page Dynamic Featured Doctors & Contact Form Handler
   -------------------------------------------------------------------------- */
function renderHomeFeaturedDoctors() {
  const grid = document.getElementById("featured-doctors-grid");
  if (!grid) return;

  const doctors = getData(STORAGE_KEYS.DOCTORS, []).slice(0, 4);
  if (doctors.length === 0) {
    grid.innerHTML = '<div class="empty-state"><p>No doctors available at the moment.</p></div>';
    return;
  }

  grid.innerHTML = doctors.map(function (doc) {
    return (
      '<article class="doctor-card">' +
        '<div class="doctor-card-top">' +
          '<img src="' + escapeHtml(doc.image || "assets/images/doctor-default.svg") + '" alt="' + escapeHtml(doc.name) + '" class="doctor-avatar">' +
          '<div>' +
            '<span class="doctor-specialty-badge">' + escapeHtml(doc.specialization) + '</span>' +
            '<h3 style="font-size:1.05rem;">' + escapeHtml(doc.name) + '</h3>' +
            '<p class="text-muted" style="font-size:0.82rem;">' + escapeHtml(doc.qualification || "MBBS, MD") + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="doctor-card-body">' +
          '<div class="doctor-meta">' +
            '<div class="doctor-meta-row"><span>Experience</span><strong>' + doc.experience + ' Years</strong></div>' +
            '<div class="doctor-meta-row"><span>Consultation Fee</span><strong>' + formatCurrency(doc.fee) + '</strong></div>' +
          '</div>' +
          '<div class="doctor-card-actions">' +
            '<a href="doctors.html" class="btn btn-light btn-sm">All Doctors</a>' +
            '<a href="appointment.html?doctorId=' + encodeURIComponent(doc.id) + '" class="btn btn-primary btn-sm">Book Now</a>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }).join("");
}

function initContactForm() {
  const form = document.getElementById("contact-form");
  if (!form) return;

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    const name = document.getElementById("contact-name").value.trim();
    const email = document.getElementById("contact-email").value.trim();
    const phone = document.getElementById("contact-phone").value.trim();
    const subject = document.getElementById("contact-subject").value.trim();
    const message = document.getElementById("contact-message").value.trim();

    if (!name || !email || !phone || !subject || !message) {
      showToast("Please fill in all required fields.", "error");
      return;
    }
    if (!isValidEmail(email)) {
      showToast("Please enter a valid email address.", "error");
      return;
    }
    if (!isValidPhone(phone)) {
      showToast("Please enter a valid 10-digit phone number.", "error");
      return;
    }

    showLoading(function () {
      const messages = getData(STORAGE_KEYS.MESSAGES, []);
      messages.unshift({
        id: "MSG-" + Date.now().toString().slice(-4),
        name: name,
        email: email,
        phone: phone,
        subject: subject,
        message: message,
        date: getTodayISO()
      });
      saveData(STORAGE_KEYS.MESSAGES, messages);
      form.reset();
      showToast("Thank you! Your message has been sent to our support desk.", "success");
    });
  });
}

// Initialize core app on every page load
document.addEventListener("DOMContentLoaded", function () {
  seedInitialData();
  initNavigation();
  renderHomeFeaturedDoctors();
  initContactForm();
});

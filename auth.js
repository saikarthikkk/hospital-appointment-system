/* ==========================================================================
   auth.js — Patient Registration, Patient/Admin Login & Route Protection
   ========================================================================== */

// Helper to display or clear field-level validation errors
function setFieldError(inputId, errorId, message) {
  const input = document.getElementById(inputId);
  const errorEl = document.getElementById(errorId);
  if (input) {
    if (message) {
      input.classList.add("is-invalid");
    } else {
      input.classList.remove("is-invalid");
    }
  }
  if (errorEl) {
    errorEl.textContent = message || "";
  }
}

/* --------------------------------------------------------------------------
   Route Protection Guards (Called by patient.js and admin.js)
   -------------------------------------------------------------------------- */
function requirePatientAuth() {
  const user = getCurrentUser();
  if (!user || user.role !== "patient") {
    showToast("Please log in as a patient to access your dashboard.", "warning");
    window.location.href = "login.html";
    return null;
  }
  return user;
}

function requireAdminAuth() {
  const user = getCurrentUser();
  if (!user || user.role !== "admin") {
    showToast("Admin authentication required.", "warning");
    window.location.href = "login.html?tab=admin";
    return null;
  }
  return user;
}

/* --------------------------------------------------------------------------
   Patient Registration Handler (register.html)
   -------------------------------------------------------------------------- */
function initRegisterPage() {
  const form = document.getElementById("register-form");
  if (!form) return;

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    const name = document.getElementById("reg-name").value.trim();
    const email = document.getElementById("reg-email").value.trim().toLowerCase();
    const phone = document.getElementById("reg-phone").value.trim();
    const age = Number(document.getElementById("reg-age").value);
    const gender = document.getElementById("reg-gender").value;
    const password = document.getElementById("reg-password").value;
    const confirmPassword = document.getElementById("reg-confirm-password").value;

    let isValid = true;

    // Validate Name
    if (name.length < 2) {
      setFieldError("reg-name", "err-reg-name", "Please enter your full name.");
      isValid = false;
    } else {
      setFieldError("reg-name", "err-reg-name", "");
    }

    // Validate Email
    if (!isValidEmail(email)) {
      setFieldError("reg-email", "err-reg-email", "Enter a valid email address.");
      isValid = false;
    } else {
      setFieldError("reg-email", "err-reg-email", "");
    }

    // Validate Phone
    if (!isValidPhone(phone)) {
      setFieldError("reg-phone", "err-reg-phone", "Enter a valid 10-digit phone number.");
      isValid = false;
    } else {
      setFieldError("reg-phone", "err-reg-phone", "");
    }

    // Validate Age
    if (!age || age < 1 || age > 120) {
      setFieldError("reg-age", "err-reg-age", "Enter a valid age (1–120).");
      isValid = false;
    } else {
      setFieldError("reg-age", "err-reg-age", "");
    }

    // Validate Gender
    if (!gender) {
      setFieldError("reg-gender", "err-reg-gender", "Please select your gender.");
      isValid = false;
    } else {
      setFieldError("reg-gender", "err-reg-gender", "");
    }

    // Validate Password
    if (password.length < 6) {
      setFieldError("reg-password", "err-reg-password", "Password must be at least 6 characters.");
      isValid = false;
    } else {
      setFieldError("reg-password", "err-reg-password", "");
    }

    // Validate Password Confirmation
    if (confirmPassword !== password) {
      setFieldError("reg-confirm-password", "err-reg-confirm-password", "Passwords do not match.");
      isValid = false;
    } else {
      setFieldError("reg-confirm-password", "err-reg-confirm-password", "");
    }

    if (!isValid) {
      showToast("Please fix the highlighted errors.", "error");
      return;
    }

    // Check for existing email in LocalStorage
    const patients = getData(STORAGE_KEYS.PATIENTS, []);
    const duplicate = patients.find(function (p) {
      return p.email.toLowerCase() === email;
    });

    if (duplicate) {
      setFieldError("reg-email", "err-reg-email", "An account with this email already exists.");
      showToast("This email is already registered. Please login instead.", "error");
      return;
    }

    // Create new patient record
    const newPatient = {
      id: "PAT-" + (1000 + patients.length + 1),
      name: name,
      email: email,
      phone: phone.replace(/\D/g, ""),
      age: age,
      gender: gender,
      password: password,
      address: "",
      registeredAt: getTodayISO()
    };

    showLoading(function () {
      patients.push(newPatient);
      saveData(STORAGE_KEYS.PATIENTS, patients);

      // Automatically log in the newly registered patient
      setCurrentUser({
        role: "patient",
        id: newPatient.id,
        name: newPatient.name,
        email: newPatient.email
      });

      showToast("Registration successful! Redirecting to your dashboard...", "success");
      setTimeout(function () {
        window.location.href = "patient-dashboard.html";
      }, 700);
    });
  });
}

/* --------------------------------------------------------------------------
   Login Page Handler (login.html — Patient & Admin Tabs)
   -------------------------------------------------------------------------- */
function initLoginPage() {
  const patientForm = document.getElementById("patient-login-form");
  const adminForm = document.getElementById("admin-login-form");
  if (!patientForm || !adminForm) return;

  const tabPatientBtn = document.getElementById("tab-patient-btn");
  const tabAdminBtn = document.getElementById("tab-admin-btn");
  const patientPanel = document.getElementById("patient-login-panel");
  const adminPanel = document.getElementById("admin-login-panel");

  function switchTab(tabName) {
    if (tabName === "admin") {
      tabAdminBtn.classList.add("active");
      tabPatientBtn.classList.remove("active");
      adminPanel.classList.remove("hidden");
      patientPanel.classList.add("hidden");
    } else {
      tabPatientBtn.classList.add("active");
      tabAdminBtn.classList.remove("active");
      patientPanel.classList.remove("hidden");
      adminPanel.classList.add("hidden");
    }
  }

  tabPatientBtn.addEventListener("click", function () { switchTab("patient"); });
  tabAdminBtn.addEventListener("click", function () { switchTab("admin"); });

  // Open Admin tab automatically if URL contains ?tab=admin
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get("tab") === "admin") {
    switchTab("admin");
  }

  // Demo quick-fill buttons for smooth viva demonstration
  const fillPatientBtn = document.getElementById("fill-demo-patient");
  if (fillPatientBtn) {
    fillPatientBtn.addEventListener("click", function () {
      document.getElementById("patient-email").value = "patient@medcare.com";
      document.getElementById("patient-password").value = "patient123";
    });
  }

  const fillAdminBtn = document.getElementById("fill-demo-admin");
  if (fillAdminBtn) {
    fillAdminBtn.addEventListener("click", function () {
      document.getElementById("admin-email").value = "admin@medcare.com";
      document.getElementById("admin-password").value = "admin123";
    });
  }

  // Handle Patient Login Submission
  patientForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const email = document.getElementById("patient-email").value.trim().toLowerCase();
    const password = document.getElementById("patient-password").value;

    if (!isValidEmail(email) || !password) {
      showToast("Please enter a valid email and password.", "error");
      return;
    }

    const patients = getData(STORAGE_KEYS.PATIENTS, []);
    const matchedPatient = patients.find(function (p) {
      return p.email.toLowerCase() === email && p.password === password;
    });

    if (!matchedPatient) {
      showToast("Invalid patient email or password.", "error");
      return;
    }

    showLoading(function () {
      setCurrentUser({
        role: "patient",
        id: matchedPatient.id,
        name: matchedPatient.name,
        email: matchedPatient.email
      });
      showToast("Welcome back, " + matchedPatient.name + "!", "success");
      setTimeout(function () {
        window.location.href = "patient-dashboard.html";
      }, 600);
    });
  });

  // Handle Admin Login Submission
  adminForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const email = document.getElementById("admin-email").value.trim().toLowerCase();
    const password = document.getElementById("admin-password").value;
    const adminAccount = getData(STORAGE_KEYS.ADMIN, null);

    if (!adminAccount || adminAccount.email.toLowerCase() !== email || adminAccount.password !== password) {
      showToast("Invalid administrator credentials.", "error");
      return;
    }

    showLoading(function () {
      setCurrentUser({
        role: "admin",
        id: adminAccount.id,
        name: adminAccount.name,
        email: adminAccount.email
      });
      showToast("Admin login successful!", "success");
      setTimeout(function () {
        window.location.href = "admin-dashboard.html";
      }, 600);
    });
  });
}

document.addEventListener("DOMContentLoaded", function () {
  initRegisterPage();
  initLoginPage();
});

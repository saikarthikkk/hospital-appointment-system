/* ==========================================================================
   doctors.js — Doctor Directory Rendering, Search, Filter & Profile Modal
   ========================================================================== */

function initDoctorsPage() {
  const grid = document.getElementById("doctors-grid");
  if (!grid) return;

  const searchInput = document.getElementById("doctor-search");
  const deptSelect = document.getElementById("department-filter");
  const resetBtn = document.getElementById("reset-filters-btn");
  const countLabel = document.getElementById("doctors-count");

  // Populate specialization dropdown from DEPARTMENTS + any custom doctor departments
  function populateDepartmentFilter() {
    const doctors = getData(STORAGE_KEYS.DOCTORS, []);
    const uniqueDepts = Array.from(
      new Set(DEPARTMENTS.concat(doctors.map(function (d) { return d.specialization; })))
    ).sort();

    deptSelect.innerHTML = '<option value="all">All Specializations</option>';
    uniqueDepts.forEach(function (dept) {
      const option = document.createElement("option");
      option.value = dept;
      option.textContent = dept;
      deptSelect.appendChild(option);
    });

    // Support URL query parameter e.g. doctors.html?department=Cardiology
    const urlParams = new URLSearchParams(window.location.search);
    const preDept = urlParams.get("department");
    if (preDept) {
      deptSelect.value = preDept;
    }
  }

  // Filter and render doctor cards
  function renderDoctors() {
    const doctors = getData(STORAGE_KEYS.DOCTORS, []);
    const searchTerm = searchInput.value.trim().toLowerCase();
    const selectedDept = deptSelect.value;

    const filtered = doctors.filter(function (doc) {
      const matchesDept = selectedDept === "all" || doc.specialization === selectedDept;
      const matchesSearch =
        !searchTerm ||
        doc.name.toLowerCase().includes(searchTerm) ||
        doc.specialization.toLowerCase().includes(searchTerm) ||
        (doc.qualification && doc.qualification.toLowerCase().includes(searchTerm));
      return matchesDept && matchesSearch;
    });

    if (countLabel) {
      countLabel.textContent = "Showing " + filtered.length + " of " + doctors.length + " specialist" + (doctors.length === 1 ? "" : "s");
    }

    if (filtered.length === 0) {
      grid.innerHTML =
        '<div class="empty-state" style="grid-column:1 / -1;">' +
          '<h3>No Doctors Found</h3>' +
          '<p>Try adjusting your search keywords or selecting another specialization.</p>' +
          '<button type="button" class="btn btn-outline btn-sm" id="inline-reset-btn">Clear Filters</button>' +
        '</div>';
      const inlineReset = document.getElementById("inline-reset-btn");
      if (inlineReset) {
        inlineReset.addEventListener("click", resetFilters);
      }
      return;
    }

    grid.innerHTML = filtered.map(function (doc) {
      return (
        '<article class="doctor-card">' +
          '<div class="doctor-card-top">' +
            '<img src="' + escapeHtml(doc.image || "assets/images/doctor-default.svg") + '" alt="' + escapeHtml(doc.name) + '" class="doctor-avatar">' +
            '<div>' +
              '<span class="doctor-specialty-badge">' + escapeHtml(doc.specialization) + '</span>' +
              '<h3 style="font-size:1.08rem;">' + escapeHtml(doc.name) + '</h3>' +
              '<p class="text-muted" style="font-size:0.82rem;">' + escapeHtml(doc.qualification || "MBBS, MD") + '</p>' +
            '</div>' +
          '</div>' +
          '<div class="doctor-card-body">' +
            '<div class="doctor-meta">' +
              '<div class="doctor-meta-row"><span>Experience</span><strong>' + doc.experience + ' Years</strong></div>' +
              '<div class="doctor-meta-row"><span>Consultation Fee</span><strong>' + formatCurrency(doc.fee) + '</strong></div>' +
              '<div class="doctor-meta-row"><span>Available Days</span><strong>' + escapeHtml(doc.availableDays) + '</strong></div>' +
            '</div>' +
            '<div class="doctor-card-actions">' +
              '<button type="button" class="btn btn-light btn-sm view-profile-btn" data-id="' + escapeHtml(doc.id) + '">View Profile</button>' +
              '<a href="appointment.html?doctorId=' + encodeURIComponent(doc.id) + '" class="btn btn-primary btn-sm">Book Appointment</a>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join("");

    // Bind View Profile buttons
    grid.querySelectorAll(".view-profile-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openDoctorProfileModal(btn.getAttribute("data-id"));
      });
    });
  }

  function resetFilters() {
    searchInput.value = "";
    deptSelect.value = "all";
    renderDoctors();
  }

  // Open Doctor Profile Modal
  function openDoctorProfileModal(doctorId) {
    const doctors = getData(STORAGE_KEYS.DOCTORS, []);
    const doc = doctors.find(function (d) { return d.id === doctorId; });
    if (!doc) return;

    const modal = document.getElementById("doctor-profile-modal");
    const content = document.getElementById("doctor-profile-content");
    const bookLink = document.getElementById("modal-book-link");

    content.innerHTML =
      '<div style="display:flex;align-items:center;gap:18px;margin-bottom:20px;flex-wrap:wrap;">' +
        '<img src="' + escapeHtml(doc.image || "assets/images/doctor-default.svg") + '" alt="' + escapeHtml(doc.name) + '" class="doctor-avatar" style="width:92px;height:92px;">' +
        '<div>' +
          '<span class="section-badge" style="margin-bottom:6px;">' + escapeHtml(doc.specialization) + '</span>' +
          '<h3 style="font-size:1.35rem;">' + escapeHtml(doc.name) + '</h3>' +
          '<p class="text-muted">' + escapeHtml(doc.qualification || "MBBS, MD") + '</p>' +
        '</div>' +
      '</div>' +
      '<p style="margin-bottom:18px;">' + escapeHtml(doc.bio || "Experienced specialist committed to patient-centered care.") + '</p>' +
      '<div class="summary-grid" style="margin:0;">' +
        '<div class="summary-item"><span>Experience</span><strong>' + doc.experience + ' Years</strong></div>' +
        '<div class="summary-item"><span>Consultation Fee</span><strong>' + formatCurrency(doc.fee) + '</strong></div>' +
        '<div class="summary-item"><span>Available Days</span><strong>' + escapeHtml(doc.availableDays) + '</strong></div>' +
        '<div class="summary-item"><span>Doctor ID</span><strong>' + escapeHtml(doc.id) + '</strong></div>' +
      '</div>';

    bookLink.setAttribute("href", "appointment.html?doctorId=" + encodeURIComponent(doc.id));
    modal.classList.add("open");
  }

  // Modal Close Controls
  const modal = document.getElementById("doctor-profile-modal");
  const closeModalBtn = document.getElementById("close-doctor-modal");
  const dismissModalBtn = document.getElementById("dismiss-doctor-modal");

  function closeDoctorModal() {
    if (modal) modal.classList.remove("open");
  }

  if (closeModalBtn) closeModalBtn.addEventListener("click", closeDoctorModal);
  if (dismissModalBtn) dismissModalBtn.addEventListener("click", closeDoctorModal);
  if (modal) {
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeDoctorModal();
    });
  }

  searchInput.addEventListener("input", renderDoctors);
  deptSelect.addEventListener("change", renderDoctors);
  if (resetBtn) resetBtn.addEventListener("click", resetFilters);

  populateDepartmentFilter();
  renderDoctors();
}

document.addEventListener("DOMContentLoaded", initDoctorsPage);

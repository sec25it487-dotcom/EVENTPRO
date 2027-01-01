const STUDENT_LIMIT = 40;
const STORAGE_KEY = "eventpro_state_v1";
const CATEGORIES = ["Technical", "Cultural", "Workshop", "Sports", "Innovation"];

const SEED_EVENTS = [
  {
    id: "EVT-101",
    name: "CodeSprint 2027",
    category: "Technical",
    date: "2027-02-18",
    time: "09:30",
    venue: "Main Auditorium",
    description: "24-hour inter-departmental coding and algorithms hackathon.",
    image: "",
    maxParticipants: 150,
    deadline: "2027-02-15"
  },
  {
    id: "EVT-102",
    name: "Rhythm Cultural Fest",
    category: "Cultural",
    date: "2027-02-26",
    time: "17:00",
    venue: "Open Air Amphitheatre",
    description: "Annual college music, dance, and drama showcase.",
    image: "",
    maxParticipants: 300,
    deadline: "2027-02-22"
  },
  {
    id: "EVT-103",
    name: "AI Innovation Workshop",
    category: "Workshop",
    date: "2027-03-05",
    time: "10:00",
    venue: "AI Lab 2",
    description: "Hands-on session on LLM agents, RAG pipelines, and deployment.",
    image: "",
    maxParticipants: 80,
    deadline: "2027-03-02"
  },
  {
    id: "EVT-104",
    name: "Campus Sports League",
    category: "Sports",
    date: "2027-03-12",
    time: "08:00",
    venue: "Sports Complex",
    description: "Inter-department basketball, volleyball, and athletics tournament.",
    image: "",
    maxParticipants: 200,
    deadline: "2027-03-08"
  },
  {
    id: "EVT-105",
    name: "Startup Idea Challenge",
    category: "Innovation",
    date: "2027-03-20",
    time: "11:00",
    venue: "Seminar Hall B",
    description: "Pitch early-stage prototypes to alumni founders and mentors.",
    image: "",
    maxParticipants: 100,
    deadline: "2027-03-16"
  },
  {
    id: "EVT-106",
    name: "Web Development Bootcamp",
    category: "Technical",
    date: "2026-11-14",
    time: "09:00",
    venue: "CS Lab 1",
    description: "Full-stack fundamentals completed for first- and second-year cohorts.",
    image: "",
    maxParticipants: 90,
    deadline: "2026-11-10"
  }
];

const SEED_STUDENTS = [
  { id: "STU-101", name: "Aravind Kumar", regNo: "310624104001", email: "aravind@college.edu", dept: "CSE", year: "3rd Year" },
  { id: "STU-102", name: "Divya Krishnan", regNo: "310624104002", email: "divya@college.edu", dept: "IT", year: "3rd Year" },
  { id: "STU-103", name: "Karthik Sundar", regNo: "310624105003", email: "karthik@college.edu", dept: "ECE", year: "2nd Year" },
  { id: "STU-104", name: "Meena Rajesh", regNo: "310624104004", email: "meena@college.edu", dept: "AIDS", year: "4th Year" },
  { id: "STU-105", name: "Pranav Nair", regNo: "310624106005", email: "pranav@college.edu", dept: "MECH", year: "2nd Year" }
];

const SEED_REGISTRATIONS = [
  { regId: "REG-1001", studentId: "STU-101", studentName: "Aravind Kumar", eventId: "EVT-101", eventName: "CodeSprint 2027", date: "2027-01-01", status: "Confirmed" },
  { regId: "REG-1002", studentId: "STU-102", studentName: "Divya Krishnan", eventId: "EVT-102", eventName: "Rhythm Cultural Fest", date: "2027-01-01", status: "Confirmed" },
  { regId: "REG-1003", studentId: "STU-103", studentName: "Karthik Sundar", eventId: "EVT-103", eventName: "AI Innovation Workshop", date: "2027-01-01", status: "Confirmed" }
];

function cloneList(items) {
  return items.map(function (item) {
    return Object.assign({}, item);
  });
}

function createDefaultState() {
  return {
    role: "guest",
    activeView: "dashboard",
    selectedCategory: "All",
    events: cloneList(SEED_EVENTS),
    students: cloneList(SEED_STUDENTS),
    registrations: cloneList(SEED_REGISTRATIONS),
    settings: {
      apiBaseUrl: "http://localhost:8080/api",
      useBackend: false
    }
  };
}

let state = createDefaultState();
let toastTimer = null;

function byId(id) {
  return document.getElementById(id);
}

function setText(id, value) {
  const el = byId(id);
  if (el) el.textContent = String(value);
}

function loadState() {
  const fallback = createDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      role: parsed.role || "guest",
      activeView: parsed.activeView || "dashboard",
      selectedCategory: parsed.selectedCategory || "All",
      events: Array.isArray(parsed.events) ? parsed.events : fallback.events,
      students: Array.isArray(parsed.students) ? parsed.students : fallback.students,
      registrations: Array.isArray(parsed.registrations) ? parsed.registrations : fallback.registrations,
      settings: Object.assign({}, fallback.settings, parsed.settings || {})
    };
  } catch (err) {
    return fallback;
  }
}

function saveState() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    // Ignore storage quota errors
  }
}

function showToast(msg) {
  const toast = byId("toast");
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(function () {
    toast.classList.remove("show");
  }, 3000);
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function isUpcoming(event) {
  return Boolean(event && event.date && event.date >= todayISO());
}

function isAdmin() {
  return state.role === "admin";
}

function requireAdmin(actionLabel) {
  if (isAdmin()) return true;
  showToast("Admin login required to " + actionLabel + ".");
  openModal("adminModal");
  return false;
}

async function syncWithBackend(method, path, payload) {
  if (!state.settings.useBackend) return;
  const base = String(state.settings.apiBaseUrl || "").replace(/\/+$/, "");
  if (!base) return;
  try {
    const res = await fetch(base + path, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: payload ? JSON.stringify(payload) : undefined
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
  } catch (err) {
    showToast("Backend unreachable — kept change in local state.");
  }
}

function setView(viewName) {
  state.activeView = viewName;
  saveState();

  document.querySelectorAll(".view").forEach(function (v) {
    v.classList.toggle("active", v.id === "view-" + viewName);
  });
  document.querySelectorAll(".nav-item").forEach(function (b) {
    b.classList.toggle("active", b.dataset.view === viewName);
  });

  const sidebar = byId("sidebar");
  if (sidebar) sidebar.classList.remove("open");
  renderAll();
}

function openModal(id) {
  const el = byId(id);
  if (el) el.hidden = false;
}

function closeModal(id) {
  const el = byId(id);
  if (el) el.hidden = true;
}

function updateRoleUI() {
  const label = state.role === "admin" ? "Admin" : state.role === "student" ? "Student" : "Guest View";
  setText("currentRoleLabel", label);
  setText("mobileRoleBadge", label);
}

function escapeHtml(str) {
  return String(str == null ? "" : str).replace(/[&<>"']/g, function (m) {
    const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return map[m];
  });
}

function escapeAttr(str) {
  return String(str == null ? "" : str).replace(/"/g, "&quot;");
}

function renderAll() {
  updateRoleUI();
  renderDashboard();
  renderEvents();
  renderStudents();
  renderRegistrations();
  renderReports();
  renderSettings();
}

function renderDashboard() {
  const confirmedRegs = state.registrations.filter(function (r) { return r.status === "Confirmed"; });
  const upcoming = state.events.filter(isUpcoming);

  setText("statTotalEvents", state.events.length);
  setText("statTotalStudents", state.students.length);
  setText("statStudentCapMeta", "Cap: " + state.students.length + " / " + STUDENT_LIMIT);
  setText("statUpcomingEvents", upcoming.length);
  setText("statTotalRegistrations", confirmedRegs.length);

  const upList = byId("dashUpcomingList");
  if (upList) {
    upList.innerHTML = upcoming.length
      ? upcoming.slice(0, 4).map(function (e) {
          return '<div class="list-row"><div><strong>' + escapeHtml(e.name) + '</strong><small>' + e.date + " • " + escapeHtml(e.venue) + '</small></div><span class="badge badge-ok">' + escapeHtml(e.category) + "</span></div>";
        }).join("")
      : '<div class="empty-state">No upcoming events</div>';
  }

  const recentEv = byId("dashRecentEventsList");
  if (recentEv) {
    recentEv.innerHTML = state.events.length
      ? state.events.slice(-4).reverse().map(function (e) {
          return '<div class="list-row"><div><strong>' + escapeHtml(e.name) + '</strong><small>' + e.date + " • " + e.time + '</small></div><span class="badge">' + escapeHtml(e.category) + "</span></div>";
        }).join("")
      : '<div class="empty-state">No events added yet</div>';
  }

  const catOverview = byId("dashCategoryOverview");
  if (catOverview) {
    catOverview.innerHTML = CATEGORIES.map(function (cat) {
      const count = state.events.filter(function (e) { return e.category === cat; }).length;
      return '<div class="list-row"><strong>' + cat + '</strong><span class="badge">' + count + " " + (count === 1 ? "Event" : "Events") + "</span></div>";
    }).join("");
  }

  const actList = byId("dashActivityList");
  if (actList) {
    actList.innerHTML = state.registrations.length
      ? state.registrations.slice(-5).reverse().map(function (r) {
          const badgeCls = r.status === "Confirmed" ? "badge-ok" : "badge-closed";
          return '<div class="list-row"><div><strong>' + escapeHtml(r.studentName) + '</strong><small>' + escapeHtml(r.eventName) + " • " + r.date + '</small></div><span class="badge ' + badgeCls + '">' + r.status + "</span></div>";
        }).join("")
      : '<div class="empty-state">No recent registrations</div>';
  }
}

function renderEvents() {
  const searchEl = byId("eventSearchInput");
  const q = searchEl ? searchEl.value.trim().toLowerCase() : "";
  const cat = state.selectedCategory;

  const filtered = state.events.filter(function (e) {
    const catMatch = cat === "All" || e.category === cat;
    const textMatch = !q ||
      e.name.toLowerCase().indexOf(q) !== -1 ||
      e.category.toLowerCase().indexOf(q) !== -1 ||
      e.venue.toLowerCase().indexOf(q) !== -1;
    return catMatch && textMatch;
  });

  const upcomingFiltered = filtered.filter(isUpcoming);
  const pastFiltered = filtered.filter(function (e) { return !isUpcoming(e); });

  const grid = byId("eventsGrid");
  if (grid) {
    if (!upcomingFiltered.length) {
      grid.innerHTML = '<div class="panel empty-state" style="grid-column:1/-1;">No Events Found</div>';
    } else {
      grid.innerHTML = upcomingFiltered.map(function (e) {
        const regCount = state.registrations.filter(function (r) { return r.eventId === e.id && r.status === "Confirmed"; }).length;
        const maxP = Number(e.maxParticipants || 100);
        const isFull = regCount >= maxP;
        const bannerStyle = e.image ? ' style="background-image:url(\'' + escapeAttr(e.image) + '\')"' : "";
        const capBadge = isFull ? "badge-closed" : "badge-ok";
        const capText = isFull ? "Full" : regCount + "/" + maxP + " Registered";
        const disabledAttr = isFull ? " disabled" : "";

        return (
          '<article class="event-card">' +
            '<div class="event-banner"' + bannerStyle + ">" +
              '<span class="badge">' + escapeHtml(e.category) + "</span>" +
              '<span class="badge ' + capBadge + '">' + capText + "</span>" +
            "</div>" +
            '<div class="event-body">' +
              "<h3>" + escapeHtml(e.name) + "</h3>" +
              '<div class="event-meta">' + e.date + " • " + e.time + " • " + escapeHtml(e.venue) + "</div>" +
              '<p class="event-desc">' + escapeHtml(e.description) + "</p>" +
              '<div class="event-actions">' +
                '<button type="button" class="btn btn-primary btn-sm" data-action="register-event" data-id="' + escapeAttr(e.id) + '"' + disabledAttr + ">Register Now</button>" +
                '<button type="button" class="btn btn-outline btn-sm" data-action="edit-event" data-id="' + escapeAttr(e.id) + '">Edit</button>' +
                '<button type="button" class="btn btn-danger btn-sm" data-action="delete-event" data-id="' + escapeAttr(e.id) + '">Delete</button>' +
              "</div>" +
            "</div>" +
          "</article>"
        );
      }).join("");
    }
  }

  const pastList = byId("pastEventsList");
  if (pastList) {
    pastList.innerHTML = pastFiltered.length
      ? pastFiltered.map(function (e) {
          return '<div class="list-row"><div><strong>' + escapeHtml(e.name) + '</strong><small>' + e.date + " • " + escapeHtml(e.venue) + " • " + escapeHtml(e.category) + '</small></div><span class="badge badge-closed">Completed</span></div>';
        }).join("")
      : '<div class="empty-state">No completed events</div>';
  }
}

function renderStudents() {
  setText("studentLimitSubtitle", "Registered students: " + state.students.length + " / " + STUDENT_LIMIT);

  const searchEl = byId("studentSearchInput");
  const q = searchEl ? searchEl.value.trim().toLowerCase() : "";
  const list = state.students.filter(function (s) {
    return !q ||
      s.name.toLowerCase().indexOf(q) !== -1 ||
      s.id.toLowerCase().indexOf(q) !== -1 ||
      s.regNo.toLowerCase().indexOf(q) !== -1 ||
      s.email.toLowerCase().indexOf(q) !== -1;
  });

  const tbody = byId("studentsTableBody");
  if (!tbody) return;

  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No student found</td></tr>';
    return;
  }

  tbody.innerHTML = list.map(function (s) {
    const count = state.registrations.filter(function (r) { return r.studentId === s.id && r.status === "Confirmed"; }).length;
    return (
      "<tr>" +
        "<td><strong>" + escapeHtml(s.name) + "</strong></td>" +
        "<td>" + escapeHtml(s.id) + "</td>" +
        "<td>" + escapeHtml(s.regNo) + "</td>" +
        "<td>" + escapeHtml(s.email) + "</td>" +
        "<td>" + escapeHtml(s.dept) + "</td>" +
        "<td>" + escapeHtml(s.year) + "</td>" +
        "<td>" + count + "</td>" +
        '<td><button type="button" class="btn btn-danger btn-sm" data-action="delete-student" data-id="' + escapeAttr(s.id) + '">Remove</button></td>' +
      "</tr>"
    );
  }).join("");
}

function renderRegistrations() {
  const searchEl = byId("regSearchInput");
  const statusEl = byId("regStatusFilter");
  const q = searchEl ? searchEl.value.trim().toLowerCase() : "";
  const status = statusEl ? statusEl.value : "All";

  const list = state.registrations.filter(function (r) {
    const statusMatch = status === "All" || r.status === status;
    const textMatch = !q ||
      r.regId.toLowerCase().indexOf(q) !== -1 ||
      r.studentName.toLowerCase().indexOf(q) !== -1 ||
      r.studentId.toLowerCase().indexOf(q) !== -1 ||
      r.eventName.toLowerCase().indexOf(q) !== -1;
    return statusMatch && textMatch;
  });

  const tbody = byId("registrationsTableBody");
  if (!tbody) return;

  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No registrations found</td></tr>';
    return;
  }

  tbody.innerHTML = list.map(function (r) {
    const badgeCls = r.status === "Confirmed" ? "badge-ok" : "badge-closed";
    const actionBtn = r.status === "Confirmed"
      ? '<button type="button" class="btn btn-outline btn-sm" data-action="toggle-reg" data-id="' + escapeAttr(r.regId) + '" data-status="Cancelled">Cancel</button>'
      : '<button type="button" class="btn btn-primary btn-sm" data-action="toggle-reg" data-id="' + escapeAttr(r.regId) + '" data-status="Confirmed">Confirm</button>';

    return (
      "<tr>" +
        "<td>" + escapeHtml(r.regId) + "</td>" +
        "<td><strong>" + escapeHtml(r.studentName) + "</strong></td>" +
        "<td>" + escapeHtml(r.studentId) + "</td>" +
        "<td>" + escapeHtml(r.eventName) + "</td>" +
        "<td>" + r.date + "</td>" +
        '<td><span class="badge ' + badgeCls + '">' + r.status + "</span></td>" +
        "<td>" + actionBtn + "</td>" +
      "</tr>"
    );
  }).join("");
}

function renderReports() {
  const confirmed = state.registrations.filter(function (r) { return r.status === "Confirmed"; });
  const upcoming = state.events.filter(isUpcoming).length;
  const completed = state.events.length - upcoming;

  setText("repTotalEvents", state.events.length);
  setText("repTotalStudents", state.students.length);
  setText("repTotalRegs", confirmed.length);
  setText("repStatusSplit", upcoming + " / " + completed);

  const catContainer = byId("categoryChartContainer");
  if (catContainer) {
    const counts = CATEGORIES.map(function (cat) {
      return {
        label: cat,
        count: state.events.filter(function (e) { return e.category === cat; }).length
      };
    });
    const maxCat = Math.max.apply(null, [1].concat(counts.map(function (x) { return x.count; })));
    catContainer.innerHTML = counts.map(function (x) {
      const pct = Math.round((x.count / maxCat) * 100);
      return '<div class="bar-row"><div class="bar-label"><span>' + x.label + "</span><strong>" + x.count + '</strong></div><div class="bar-track"><div class="bar-fill" style="width:' + pct + '%"></div></div></div>';
    }).join("");
  }

  const evContainer = byId("eventRegChartContainer");
  if (evContainer) {
    const evCounts = state.events.map(function (e) {
      return {
        name: e.name,
        count: confirmed.filter(function (r) { return r.eventId === e.id; }).length
      };
    });
    const maxEv = Math.max.apply(null, [1].concat(evCounts.map(function (x) { return x.count; })));
    evContainer.innerHTML = evCounts.length
      ? evCounts.map(function (x) {
          const pct = Math.round((x.count / maxEv) * 100);
          return '<div class="bar-row"><div class="bar-label"><span>' + escapeHtml(x.name) + "</span><strong>" + x.count + '</strong></div><div class="bar-track"><div class="bar-fill" style="width:' + pct + '%"></div></div></div>';
        }).join("")
      : '<div class="empty-state">No event data</div>';
  }
}

function renderSettings() {
  const urlInput = byId("apiBaseUrlInput");
  const cb = byId("useBackendCheckbox");
  if (urlInput) urlInput.value = state.settings.apiBaseUrl;
  if (cb) cb.checked = Boolean(state.settings.useBackend);
}

function openAddEventModal() {
  if (!requireAdmin("add events")) return;
  setText("eventModalTitle", "Add New Event");
  const form = byId("eventForm");
  if (form) form.reset();
  const idInput = byId("eventIdInput");
  if (idInput) idInput.value = "";
  openModal("eventModal");
}

function editEvent(eventId) {
  if (!requireAdmin("edit events")) return;
  const ev = state.events.find(function (e) { return e.id === eventId; });
  if (!ev) return;

  setText("eventModalTitle", "Edit Event");
  byId("eventIdInput").value = ev.id;
  byId("eventNameInput").value = ev.name;
  byId("eventCategoryInput").value = ev.category;
  byId("eventDateInput").value = ev.date;
  byId("eventTimeInput").value = ev.time;
  byId("eventVenueInput").value = ev.venue;
  byId("eventMaxInput").value = ev.maxParticipants;
  byId("eventDeadlineInput").value = ev.deadline;
  byId("eventImageInput").value = ev.image || "";
  byId("eventDescInput").value = ev.description;
  openModal("eventModal");
}

async function deleteEvent(eventId) {
  if (!requireAdmin("delete events")) return;
  state.events = state.events.filter(function (e) { return e.id !== eventId; });
  saveState();
  await syncWithBackend("DELETE", "/events/" + eventId);
  renderAll();
  showToast("Event deleted.");
}

function openAddStudentModal() {
  if (state.students.length >= STUDENT_LIMIT) {
    showToast("Student limit reached (" + STUDENT_LIMIT + "/" + STUDENT_LIMIT + ").");
    return;
  }
  const form = byId("studentForm");
  if (form) form.reset();
  openModal("studentModal");
}

async function deleteStudent(studentId) {
  if (!requireAdmin("remove students")) return;
  state.students = state.students.filter(function (s) { return s.id !== studentId; });
  saveState();
  await syncWithBackend("DELETE", "/students/" + studentId);
  renderAll();
  showToast("Student removed.");
}

function populateRegisterDropdowns(selectedEventId) {
  const evSelect = byId("regEventSelect");
  const upcoming = state.events.filter(isUpcoming);
  if (evSelect) {
    evSelect.innerHTML = upcoming.map(function (e) {
      return '<option value="' + escapeAttr(e.id) + '">' + escapeHtml(e.name) + " (" + e.date + ")</option>";
    }).join("");
    if (selectedEventId) evSelect.value = selectedEventId;
  }

  const stuSelect = byId("regStudentSelect");
  if (stuSelect) {
    stuSelect.innerHTML = '<option value="">-- Manual Entry --</option>' +
      state.students.map(function (s) {
        return '<option value="' + escapeAttr(s.id) + '">' + escapeHtml(s.name) + " (" + escapeHtml(s.id) + ")</option>";
      }).join("");
  }
}

function openRegisterForEvent(eventId) {
  populateRegisterDropdowns(eventId);
  openModal("registerModal");
}

async function toggleRegistration(regId, nextStatus) {
  const reg = state.registrations.find(function (r) { return r.regId === regId; });
  if (!reg) return;
  reg.status = nextStatus;
  saveState();
  await syncWithBackend("PATCH", "/registrations/" + regId, { status: nextStatus });
  renderAll();
  showToast("Registration " + nextStatus.toLowerCase() + ".");
}

document.addEventListener("DOMContentLoaded", function () {
  state = loadState();

  document.querySelectorAll(".nav-item").forEach(function (btn) {
    btn.addEventListener("click", function () { setView(btn.dataset.view); });
  });
  document.querySelectorAll("[data-jump]").forEach(function (btn) {
    btn.addEventListener("click", function () { setView(btn.dataset.jump); });
  });
  document.querySelectorAll("[data-close]").forEach(function (btn) {
    btn.addEventListener("click", function () { closeModal(btn.dataset.close); });
  });

  const menuBtn = byId("menuToggleBtn");
  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      const sidebar = byId("sidebar");
      if (sidebar) sidebar.classList.toggle("open");
    });
  }

  document.querySelectorAll(".role-btn[data-role]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.role = btn.dataset.role;
      saveState();
      updateRoleUI();
      showToast("Switched to " + state.role + " mode.");
    });
  });

  const adminOpenBtn = byId("adminLoginOpenBtn");
  if (adminOpenBtn) adminOpenBtn.addEventListener("click", function () { openModal("adminModal"); });

  const adminForm = byId("adminLoginForm");
  if (adminForm) {
    adminForm.addEventListener("submit", function (e) {
      e.preventDefault();
      const email = byId("adminEmailInput").value.trim().toLowerCase();
      const pass = byId("adminPasswordInput").value;
      if (email === "admin@eventpro.edu" && pass === "Admin@2027") {
        state.role = "admin";
        saveState();
        closeModal("adminModal");
        updateRoleUI();
        showToast("Admin authenticated.");
      } else {
        showToast("Invalid admin credentials.");
      }
    });
  }

  if (byId("dashAddEventBtn")) byId("dashAddEventBtn").addEventListener("click", openAddEventModal);
  if (byId("eventsAddEventBtn")) byId("eventsAddEventBtn").addEventListener("click", openAddEventModal);
  if (byId("dashAddStudentBtn")) byId("dashAddStudentBtn").addEventListener("click", openAddStudentModal);
  if (byId("studentsAddBtn")) byId("studentsAddBtn").addEventListener("click", openAddStudentModal);

  const openRegBtn = byId("openRegisterModalBtn");
  if (openRegBtn) {
    openRegBtn.addEventListener("click", function () {
      populateRegisterDropdowns();
      openModal("registerModal");
    });
  }

  document.addEventListener("click", function (e) {
    const target = e.target.closest("[data-action]");
    if (!target) return;
    const action = target.dataset.action;
    const id = target.dataset.id;

    if (action === "register-event") openRegisterForEvent(id);
    else if (action === "edit-event") editEvent(id);
    else if (action === "delete-event") deleteEvent(id);
    else if (action === "delete-student") deleteStudent(id);
    else if (action === "toggle-reg") toggleRegistration(id, target.dataset.status);
  });

  const regStuSelect = byId("regStudentSelect");
  if (regStuSelect) {
    regStuSelect.addEventListener("change", function (e) {
      const stu = state.students.find(function (s) { return s.id === e.target.value; });
      if (!stu) return;
      byId("regNameInput").value = stu.name;
      byId("regStudentIdInput").value = stu.id;
      byId("regNoInput").value = stu.regNo;
      byId("regEmailInput").value = stu.email;
      byId("regDeptInput").value = stu.dept;
      byId("regYearInput").value = stu.year;
    });
  }

  const eventForm = byId("eventForm");
  if (eventForm) {
    eventForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!requireAdmin("save events")) return;

      const existingId = byId("eventIdInput").value;
      const payload = {
        id: existingId || "EVT-" + Date.now().toString().slice(-4),
        name: byId("eventNameInput").value.trim(),
        category: byId("eventCategoryInput").value,
        date: byId("eventDateInput").value,
        time: byId("eventTimeInput").value,
        venue: byId("eventVenueInput").value.trim(),
        maxParticipants: Number(byId("eventMaxInput").value),
        deadline: byId("eventDeadlineInput").value,
        image: byId("eventImageInput").value.trim(),
        description: byId("eventDescInput").value.trim()
      };

      if (existingId) {
        state.events = state.events.map(function (ev) { return ev.id === existingId ? payload : ev; });
        await syncWithBackend("PUT", "/events/" + existingId, payload);
        showToast("Event updated.");
      } else {
        state.events.push(payload);
        await syncWithBackend("POST", "/events", payload);
        showToast("New event added.");
      }

      saveState();
      closeModal("eventModal");
      renderAll();
    });
  }

  const studentForm = byId("studentForm");
  if (studentForm) {
    studentForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (state.students.length >= STUDENT_LIMIT) {
        showToast("Maximum limit of " + STUDENT_LIMIT + " students reached.");
        return;
      }

      const student = {
        name: byId("studentNameInput").value.trim(),
        id: byId("studentIdInput").value.trim(),
        regNo: byId("studentRegNoInput").value.trim(),
        email: byId("studentEmailInput").value.trim().toLowerCase(),
        dept: byId("studentDeptInput").value.trim(),
        year: byId("studentYearInput").value
      };

      const dup = state.students.some(function (s) {
        return s.id.toLowerCase() === student.id.toLowerCase() || s.regNo === student.regNo;
      });
      if (dup) {
        showToast("Student ID or Register Number already exists.");
        return;
      }

      state.students.push(student);
      saveState();
      await syncWithBackend("POST", "/students", student);
      closeModal("studentModal");
      renderAll();
      showToast("Student added (" + state.students.length + "/" + STUDENT_LIMIT + ").");
    });
  }

  const registerForm = byId("registerForm");
  if (registerForm) {
    registerForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const eventId = byId("regEventSelect").value;
      const ev = state.events.find(function (x) { return x.id === eventId; });
      if (!ev) return;

      const studentId = byId("regStudentIdInput").value.trim();
      const studentName = byId("regNameInput").value.trim();
      const email = byId("regEmailInput").value.trim().toLowerCase();

      const duplicate = state.registrations.some(function (r) {
        return r.eventId === eventId && r.status === "Confirmed" &&
          (r.studentId.toLowerCase() === studentId.toLowerCase() || r.email === email);
      });
      if (duplicate) {
        showToast("Duplicate registration prevented for this event.");
        return;
      }

      const confirmedCount = state.registrations.filter(function (r) {
        return r.eventId === eventId && r.status === "Confirmed";
      }).length;
      if (confirmedCount >= Number(ev.maxParticipants || 100)) {
        showToast("Event has reached maximum capacity.");
        return;
      }

      const reg = {
        regId: "REG-" + Date.now().toString().slice(-5),
        eventId: eventId,
        eventName: ev.name,
        studentId: studentId,
        studentName: studentName,
        regNo: byId("regNoInput").value.trim(),
        email: email,
        dept: byId("regDeptInput").value.trim(),
        year: byId("regYearInput").value,
        date: todayISO(),
        status: "Confirmed"
      };

      state.registrations.push(reg);
      saveState();
      await syncWithBackend("POST", "/registrations", reg);
      closeModal("registerModal");
      renderAll();
      showToast("Registration confirmed.");
    });
  }

  if (byId("eventSearchInput")) byId("eventSearchInput").addEventListener("input", renderEvents);
  if (byId("studentSearchInput")) byId("studentSearchInput").addEventListener("input", renderStudents);
  if (byId("regSearchInput")) byId("regSearchInput").addEventListener("input", renderRegistrations);
  if (byId("regStatusFilter")) byId("regStatusFilter").addEventListener("change", renderRegistrations);

  document.querySelectorAll("#categoryFilterGroup .chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      document.querySelectorAll("#categoryFilterGroup .chip").forEach(function (c) { c.classList.remove("active"); });
      chip.classList.add("active");
      state.selectedCategory = chip.dataset.category;
      renderEvents();
    });
  });

  const settingsForm = byId("settingsForm");
  if (settingsForm) {
    settingsForm.addEventListener("submit", function (e) {
      e.preventDefault();
      state.settings.apiBaseUrl = byId("apiBaseUrlInput").value.trim() || "http://localhost:8080/api";
      state.settings.useBackend = Boolean(byId("useBackendCheckbox").checked);
      saveState();
      showToast("Settings saved.");
    });
  }

  const seedBtn = byId("seedDataBtn");
  if (seedBtn) {
    seedBtn.addEventListener("click", function () {
      state.events = cloneList(SEED_EVENTS);
      state.students = cloneList(SEED_STUDENTS);
      state.registrations = cloneList(SEED_REGISTRATIONS);
      saveState();
      renderAll();
      showToast("Loaded 5 sample students and 6 events.");
    });
  }

  const resetBtn = byId("resetAllBtn");
  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      if (!requireAdmin("clear all data")) return;
      state.events = [];
      state.students = [];
      state.registrations = [];
      saveState();
      renderAll();
      showToast("All records cleared.");
    });
  }

  setView(state.activeView || "dashboard");
});
const API_BASE = window.location.port === "3000" ? "" : "http://localhost:8080";
let authToken = localStorage.getItem("sb_token") || "";
let currentUser = null;
let allCourses = [];
let activeView = "explore";
let activeCategory = "All";
let activeLevel = "ALL";
let enrolledIds = new Set();
let completedModuleIds = new Set();
let activeCourseId = null;
let activeLessonIndex = 0;
let adminOverview = null;
let adminUsersList = [];
let quizBank = {};
let activeQuizTopic = "";
let quizAnswers = {};
let toastTimer = null;

function notify(msg, type = "ok") {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.className = `toast ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 4000);
}

function isStaffUser() {
  const roles = getCleanRoles();
  return roles.includes("ADMIN") || roles.includes("REVIEWER");
}

function navigate(view) {
  if (view === "my-learning" && isStaffUser()) {
    view = "admin";
  }
  activeView = view;
  const views = ["explore", "my-learning", "admin", "classroom", "practice", "notifications", "studio", "profile"];
  views.forEach(v => {
    const sec = document.getElementById(`view-${v}`);
    const btn = document.getElementById(`nav-${v}`);
    if (sec) sec.classList.toggle("hidden", v !== view);
    if (btn) btn.classList.toggle("active", v === view);
  });
  window.location.hash = `#/${view}`;
  if (view === "my-learning") renderMyLearning();
  if (view === "admin") loadAdminOverview();
  if (view === "classroom") renderClassroom();
  if (view === "practice") loadQuizzes();
  if (view === "notifications") loadNotifications();
  if (view === "profile") renderProfile();
}

function openAuthModal(tab = "login") {
  document.getElementById("authModal").classList.remove("hidden");
  switchAuthTab(tab);
}

function closeAuthModal() {
  document.getElementById("authModal").classList.add("hidden");
}

function fillDemo(email) {
  document.getElementById("loginEmail").value = email;
  document.getElementById("loginPassword").value = "Password@123";
}

function switchAuthTab(tab) {
  const isLogin = tab === "login";
  document.getElementById("tabLogin").classList.toggle("active", isLogin);
  document.getElementById("tabRegister").classList.toggle("active", !isLogin);
  document.getElementById("loginForm").classList.toggle("hidden", !isLogin);
  document.getElementById("registerForm").classList.toggle("hidden", isLogin);
}

async function apiFetch(path, options = {}) {
  const headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
  if (authToken) headers["Authorization"] = `Bearer ${authToken}`;
  const res = await fetch(API_BASE + path, Object.assign({}, options, { headers }));
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    const errMsg = (data && (data.message || data.error)) || `HTTP ${res.status}`;
    throw new Error(errMsg);
  }
  return data;
}

async function checkGateway() {
  const pill = document.getElementById("gatewayStatus");
  const label = document.getElementById("gatewayText");
  try {
    const res = await fetch(API_BASE + "/actuator/health");
    const data = await res.json();
    pill.classList.add("up");
    label.textContent = `Gateway: ${data.status || "UP"}`;
  } catch {
    pill.classList.remove("up");
    label.textContent = "Gateway: Offline";
  }
}

async function handleRegister(e) {
  e.preventDefault();
  try {
    await apiFetch("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        fullName: document.getElementById("regName").value,
        email: document.getElementById("regEmail").value,
        password: document.getElementById("regPassword").value,
        role: document.getElementById("regRole").value
      })
    });
    document.getElementById("loginEmail").value = document.getElementById("regEmail").value;
    switchAuthTab("login");
    notify("Account created! Sign in to continue.", "ok");
  } catch (err) {
    notify("Registration failed: " + err.message, "error");
  }
}

async function handleLogin(e) {
  e.preventDefault();
  try {
    const data = await apiFetch("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: document.getElementById("loginEmail").value,
        password: document.getElementById("loginPassword").value
      })
    });
    authToken = data.token;
    localStorage.setItem("sb_token", authToken);
    closeAuthModal();
    await syncSession();
    if (isStaffUser()) navigate("admin");
    notify("Signed in to SkillBridge!", "ok");
  } catch (err) {
    notify("Login failed: " + err.message, "error");
  }
}

function logout() {
  authToken = "";
  currentUser = null;
  enrolledIds.clear();
  completedModuleIds.clear();
  adminOverview = null;
  adminUsersList = [];
  localStorage.removeItem("sb_token");
  updateUI();
  navigate("explore");
  notify("Signed out.", "ok");
}

async function syncSession() {
  if (!authToken) {
    updateUI();
    return;
  }
  try {
    currentUser = await apiFetch("/api/users/me");
    await loadMyProgress();
    if (isStaffUser()) {
      await loadAdminOverview();
    } else {
      await loadMyEnrollments();
      await loadQuizStats();
    }
    updateUI();
    await loadNotifications();
  } catch {
    logout();
  }
}

async function loadMyProgress() {
  if (!authToken) return;
  try {
    const ids = await apiFetch("/api/courses/progress/me");
    completedModuleIds = new Set((Array.isArray(ids) ? ids : []).map(Number));
  } catch {}
}

async function loadQuizStats() {
  if (!authToken) return;
  try {
    const stats = await apiFetch("/api/courses/quizzes/my-stats");
    const avgEl = document.getElementById("mlQuizAvg");
    const attEl = document.getElementById("mlQuizAttempts");
    if (avgEl) avgEl.textContent = stats.attemptsCount > 0 ? `${stats.averagePct}%` : "--";
    if (attEl) attEl.textContent = stats.attemptsCount || 0;
  } catch {}
}

async function loadMyEnrollments() {
  if (!authToken || isStaffUser()) return;
  try {
    const mine = await apiFetch("/api/courses/enrolled/me");
    enrolledIds = new Set((Array.isArray(mine) ? mine : []).map(c => c.id));
  } catch {}
}

function getCleanRoles() {
  if (!currentUser) return [];
  const list = Array.isArray(currentUser.roles)
    ? currentUser.roles
    : currentUser.role ? [currentUser.role] : [];
  return list.map(r => String(r).replace("ROLE_", ""));
}

function updateUI() {
  const loggedIn = Boolean(currentUser);
  document.getElementById("sidebarSignInBtn").classList.toggle("hidden", loggedIn);
  document.getElementById("sidebarLogoutBtn").classList.toggle("hidden", !loggedIn);
  document.getElementById("topJoinBtn").classList.toggle("hidden", loggedIn);
  document.getElementById("userChip").classList.toggle("hidden", !loggedIn);

  const roles = getCleanRoles();
  const staff = isStaffUser();

  document.getElementById("nav-studio").classList.toggle("hidden", !staff);
  document.getElementById("nav-admin").classList.toggle("hidden", !staff);
  document.getElementById("nav-my-learning").classList.toggle("hidden", staff);

  if (loggedIn) {
    const primaryRole = roles[0] || "STUDENT";
    document.getElementById("userChip").textContent = `${currentUser.fullName || currentUser.email} (${primaryRole})`;
  }

  if (staff && adminOverview) {
    document.getElementById("badgeAdminStudents").textContent = adminOverview.totalEnrollments || 0;
    document.getElementById("heroEnrolled").textContent = adminOverview.totalEnrollments || 0;
    document.getElementById("heroEnrolledLabel").textContent = "Total Student Enrollments";
  } else {
    document.getElementById("badgeEnrolled").textContent = enrolledIds.size;
    document.getElementById("heroEnrolled").textContent = enrolledIds.size;
    document.getElementById("heroEnrolledLabel").textContent = "Enrolled Tracks";
  }

  renderCourses();
  renderProfile();
}

async function loadCourses() {
  try {
    const courses = await apiFetch("/api/courses");
    allCourses = Array.isArray(courses) ? courses : (courses && courses.content) || [];
    document.getElementById("heroCourses").textContent = allCourses.length;
    if (!activeCourseId && allCourses.length > 0) activeCourseId = allCourses[0].id;
    renderCategoryFilters();
    renderCourses();
    populateClassroomSelect();
  } catch (err) {
    document.getElementById("coursesList").innerHTML =
      `<div class="panel-card" style="color:var(--danger)">Could not load courses: ${err.message}</div>`;
  }
}

function renderCategoryFilters() {
  const categories = ["All", ...new Set(allCourses.map(c => c.category || c.level).filter(Boolean))];
  const bar = document.getElementById("categoryFilters");
  bar.innerHTML = categories.map(cat => {
    const safe = cat.replace(/'/g, "\\'");
    return `<button class="pill ${activeCategory === cat ? "active" : ""}" onclick="setCategory('${safe}')">${cat}</button>`;
  }).join("");
}

function setCategory(cat) {
  activeCategory = cat;
  renderCategoryFilters();
  renderCourses();
}

function setLevel(lvl, btn) {
  activeLevel = lvl;
  document.querySelectorAll("#levelFilters .pill").forEach(p => p.classList.remove("active"));
  if (btn) btn.classList.add("active");
  renderCourses();
}

function renderCourses() {
  const container = document.getElementById("coursesList");
  const query = (document.getElementById("globalSearch").value || "").toLowerCase().trim();
  const staff = isStaffUser();

  const filtered = allCourses.filter(c => {
    const catVal = c.category || c.level;
    const matchesCat = activeCategory === "All" || catVal === activeCategory;
    const matchesLvl = activeLevel === "ALL" || (c.level && c.level.toUpperCase() === activeLevel);
    const matchesText = !query ||
      (c.title && c.title.toLowerCase().includes(query)) ||
      (c.description && c.description.toLowerCase().includes(query));
    return matchesCat && matchesLvl && matchesText;
  });

  if (!filtered.length) {
    container.innerHTML = `<div class="panel-card" style="grid-column:1/-1;text-align:center;">No courses match your filters.</div>`;
    return;
  }

  container.innerHTML = filtered.map((c, idx) => {
    const isEnrolled = enrolledIds.has(c.id);
    const modCount = Array.isArray(c.modules) ? c.modules.length : 3;

    let actionRight = "";
    if (staff) {
      actionRight = `<button class="btn btn-soft" onclick="navigate('admin')">Manage Roster</button>`;
    } else if (isEnrolled) {
      actionRight = `<button class="btn btn-enrolled" onclick="openClassroom(${c.id})">&#10003; Enrolled</button>`;
    } else {
      actionRight = `<button class="btn btn-primary" onclick="enrollCourse(${c.id})">Enroll Now</button>`;
    }

    return `
      <article class="course-card">
        <div class="course-thumb thumb-${idx % 4}">
          <div class="thumb-top">
            <span class="chip-dark">${modCount} VIDEO MODULES</span>
            <span class="chip-dark">${c.level || "INTERMEDIATE"}</span>
          </div>
          <span style="font-size:0.76rem;font-weight:700;">BATCH #${c.id} &bull; HD VIDEO + CERTIFICATE</span>
        </div>
        <div class="course-body">
          <div>
            <h3 class="course-title">${c.title}</h3>
            <p class="course-desc">${c.description || "Production-grade software engineering batch."}</p>
          </div>
          <div class="course-actions">
            <button class="btn btn-outline" onclick="openClassroom(${c.id})">Open Classroom</button>
            ${actionRight}
          </div>
        </div>
      </article>`;
  }).join("");
}

/* ADMIN USER DIRECTORY, ROLE PROMOTION & ROSTER MANAGEMENT */
async function loadAdminOverview() {
  if (!authToken || !isStaffUser()) return;
  try {
    const [overview, users] = await Promise.all([
      apiFetch("/api/courses/admin/overview"),
      apiFetch("/api/users").catch(() => [])
    ]);
    adminOverview = overview;
    adminUsersList = Array.isArray(users) ? users : [];

    document.getElementById("admTotalCourses").textContent = adminOverview.totalCourses || 0;
    document.getElementById("admTotalEnrollments").textContent = adminOverview.totalEnrollments || 0;
    document.getElementById("admTotalDoubts").textContent = adminOverview.totalDoubts || 0;
    document.getElementById("badgeAdminStudents").textContent = adminOverview.totalEnrollments || 0;
    document.getElementById("heroEnrolled").textContent = adminOverview.totalEnrollments || 0;

    renderAdminUsers();
    renderAdminRosters();
  } catch (err) {
    document.getElementById("adminRostersList").innerHTML =
      `<div class="panel-card" style="color:var(--danger);">Could not load Admin overview: ${err.message}</div>`;
  }
}

function renderAdminUsers() {
  const card = document.getElementById("adminUsersCard");
  if (!card) return;
  if (!adminUsersList.length) {
    card.innerHTML = `<p style="color:var(--text-muted);">No user records available.</p>`;
    return;
  }

  const rows = adminUsersList.map(u => {
    const role = (Array.isArray(u.roles) && u.roles[0] ? u.roles[0] : "ROLE_STUDENT").replace("ROLE_", "");
    const statusBadge = u.active
      ? `<span style="color:var(--success);font-weight:700;">Active</span>`
      : `<span style="color:var(--danger);font-weight:700;">Suspended</span>`;
    return `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.75rem;padding:0.75rem;border-radius:10px;background:var(--surface-alt);border:1px solid var(--border);margin-bottom:0.55rem;">
        <div>
          <strong style="font-size:0.94rem;">${u.fullName}</strong>
          <span style="font-size:0.82rem;color:var(--text-muted);"> (${u.email})</span>
          <div style="font-size:0.78rem;margin-top:0.2rem;">Role: <strong>${role}</strong> &bull; Status: ${statusBadge}</div>
        </div>
        <div style="display:flex;align-items:center;gap:0.5rem;">
          <select onchange="adminChangeUserRole(${u.id}, this.value)" style="margin-bottom:0;padding:0.4rem 0.65rem;font-size:0.82rem;">
            <option value="STUDENT" ${role === "STUDENT" ? "selected" : ""}>STUDENT</option>
            <option value="REVIEWER" ${role === "REVIEWER" ? "selected" : ""}>REVIEWER</option>
            <option value="ADMIN" ${role === "ADMIN" ? "selected" : ""}>ADMIN</option>
          </select>
          <button class="btn btn-outline" style="padding:0.4rem 0.75rem;font-size:0.8rem;" onclick="adminToggleUserStatus(${u.id})">
            ${u.active ? "Suspend" : "Activate"}
          </button>
        </div>
      </div>`;
  }).join("");

  card.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.85rem;">
      <h3>Platform User Directory &amp; Role Control (${adminUsersList.length} Accounts)</h3>
      <span class="user-chip">RBAC Authority</span>
    </div>
    ${rows}`;
}

async function adminChangeUserRole(userId, newRole) {
  try {
    await apiFetch(`/api/users/${userId}/role`, {
      method: "PATCH",
      body: JSON.stringify({ role: newRole })
    });
    notify(`Updated user role to ${newRole}.`, "ok");
    await loadAdminOverview();
  } catch (err) {
    notify("Role update failed (Admin only): " + err.message, "error");
  }
}

async function adminToggleUserStatus(userId) {
  try {
    await apiFetch(`/api/users/${userId}/toggle-active`, { method: "PATCH" });
    notify("Updated user account status.", "ok");
    await loadAdminOverview();
  } catch (err) {
    notify("Status update failed: " + err.message, "error");
  }
}

function renderAdminRosters() {
  const container = document.getElementById("adminRostersList");
  if (!container || !adminOverview) return;
  const courses = adminOverview.courses || [];

  if (!courses.length) {
    container.innerHTML = `<div class="panel-card">No courses available yet.</div>`;
    return;
  }

  container.innerHTML = courses.map(c => {
    const students = c.students || [];
    const studentRows = students.length
      ? students.map(s => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:0.65rem 0.85rem;border-radius:9px;background:var(--surface-alt);border:1px solid var(--border);margin-bottom:0.5rem;">
            <div>
              <strong style="font-size:0.9rem;">${s.studentEmail}</strong>
              <span style="display:block;font-size:0.76rem;color:var(--text-muted);">Enrolled: ${s.enrolledAt ? new Date(s.enrolledAt).toLocaleDateString() : "Active"}</span>
            </div>
            <button class="btn btn-outline" style="color:var(--danger);border-color:#fca5a5;padding:0.38rem 0.75rem;font-size:0.8rem;" onclick="adminRemoveStudent(${s.enrollmentId}, '${s.studentEmail}')">
              Remove Student
            </button>
          </div>`).join("")
      : `<p style="color:var(--text-muted);font-size:0.86rem;">No students enrolled in this batch yet.</p>`;

    return `
      <div class="panel-card">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.75rem;margin-bottom:1rem;padding-bottom:0.75rem;border-bottom:1px solid var(--border);">
          <div>
            <span class="user-chip" style="margin-bottom:0.35rem;">${c.level} &bull; ${c.enrolledCount} Enrolled</span>
            <h3 style="font-size:1.1rem;margin-top:0.25rem;">${c.title}</h3>
          </div>
          <div style="display:flex;gap:0.5rem;">
            <button class="btn btn-outline" onclick="openClassroom(${c.courseId})">Inspect Classroom</button>
            <button class="btn btn-outline" style="color:var(--danger);border-color:#fca5a5;" onclick="adminDeleteCourse(${c.courseId}, '${c.title.replace(/'/g, "\\'")}')">Delete Batch</button>
          </div>
        </div>
        <h4 style="font-size:0.84rem;text-transform:uppercase;letter-spacing:0.05em;color:var(--text-muted);margin-bottom:0.65rem;">Enrolled Student Roster</h4>
        ${studentRows}
      </div>`;
  }).join("");
}

async function adminRemoveStudent(enrollmentId, email) {
  try {
    await apiFetch(`/api/courses/admin/enrollments/${enrollmentId}`, { method: "DELETE" });
    notify(`Removed ${email} from batch.`, "ok");
    await loadAdminOverview();
  } catch (err) {
    notify("Failed to remove student: " + err.message, "error");
  }
}

async function adminDeleteCourse(courseId, title) {
  try {
    await apiFetch(`/api/courses/${courseId}`, { method: "DELETE" });
    notify(`Deleted batch "${title}".`, "ok");
    await loadCourses();
    await loadAdminOverview();
  } catch (err) {
    notify("Delete failed (Admin only): " + err.message, "error");
  }
}

/* CLASSROOM, VIDEO, DB PROGRESS & CERTIFICATES */
function openClassroom(courseId) {
  activeCourseId = courseId;
  activeLessonIndex = 0;
  navigate("classroom");
}

function toEmbedUrl(url) {
  if (!url) return "";
  const clean = url.trim();
  if (clean.includes("youtube.com/watch?v=")) {
    const id = clean.split("v=")[1].split("&")[0];
    return `https://www.youtube.com/embed/${id}`;
  }
  if (clean.includes("youtu.be/")) {
    const id = clean.split("youtu.be/")[1].split("?")[0];
    return `https://www.youtube.com/embed/${id}`;
  }
  return clean;
}

function getCourseLessons(course) {
  if (course && Array.isArray(course.modules) && course.modules.length > 0) {
    return [...course.modules]
      .sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0))
      .map((m, idx) => ({
        dbModuleId: Number(m.id),
        module: `MODULE ${m.orderIndex || idx + 1}`,
        title: m.title,
        duration: `${20 + idx * 8} mins`,
        summary: m.summary || "Hands-on architectural walkthrough and implementation lab.",
        notes: `${m.summary || ""} — Covered inside ${course.title} (${course.level || "INTERMEDIATE"}).`,
        videoUrl: m.videoUrl || ""
      }));
  }
  return [];
}

function populateClassroomSelect() {
  const sel = document.getElementById("classroomCourseSelect");
  if (!sel) return;
  sel.innerHTML = allCourses.map(c =>
    `<option value="${c.id}" ${c.id === activeCourseId ? "selected" : ""}>${c.title}</option>`
  ).join("");
}

function renderClassroom() {
  populateClassroomSelect();
  const course = allCourses.find(c => c.id === activeCourseId) || allCourses[0];
  if (!course) return;
  activeCourseId = course.id;

  const lessons = getCourseLessons(course);
  if (!lessons.length) return;
  const current = lessons[activeLessonIndex] || lessons[0];
  const doneCount = lessons.filter(l => completedModuleIds.has(l.dbModuleId)).length;
  const pct = Math.round((doneCount / lessons.length) * 100);

  document.getElementById("classCourseTitle").textContent = course.title;
  document.getElementById("classCourseMeta").textContent = `${course.level || "INTERMEDIATE"} • ${lessons.length} Syllabus Modules`;
  document.getElementById("lessonModuleTag").textContent = current.module;
  document.getElementById("lessonDurationTag").textContent = `${current.duration.toUpperCase()} • HD LECTURE`;
  document.getElementById("lessonActiveTitle").textContent = current.title;
  document.getElementById("lessonActiveSummary").textContent = current.summary;
  document.getElementById("lessonNotesBody").textContent = current.notes;

  const embedUrl = toEmbedUrl(current.videoUrl);
  const embedWrap = document.getElementById("videoEmbedWrap");
  const placeholderWrap = document.getElementById("videoPlaceholderWrap");
  const frame = document.getElementById("lessonVideoFrame");

  if (embedUrl) {
    embedWrap.classList.remove("hidden");
    placeholderWrap.classList.add("hidden");
    if (frame.src !== embedUrl) frame.src = embedUrl;
  } else {
    embedWrap.classList.add("hidden");
    placeholderWrap.classList.remove("hidden");
    frame.src = "";
  }

  const isDone = completedModuleIds.has(current.dbModuleId);
  document.getElementById("markCompleteBtn").textContent = isDone ? "Completed (Undo)" : "Mark Lesson Complete";
  document.getElementById("claimCertClassroomBtn").classList.toggle("hidden", pct < 100);
  document.getElementById("classProgressPct").textContent = `${pct}% Complete`;
  document.getElementById("classProgressFill").style.width = `${pct}%`;

  document.getElementById("lessonList").innerHTML = lessons.map((l, idx) => {
    const done = completedModuleIds.has(l.dbModuleId);
    return `
      <div class="lesson-item ${idx === activeLessonIndex ? "active" : ""}" onclick="activeLessonIndex=${idx};renderClassroom()">
        <div>
          <div style="font-size:0.72rem;font-weight:700;color:var(--primary);">${l.module}</div>
          <div style="font-size:0.88rem;font-weight:700;">${idx + 1}. ${l.title}</div>
          <div style="font-size:0.76rem;color:var(--text-muted);">${l.duration}${l.videoUrl ? " • Video" : ""}</div>
        </div>
        <span style="font-weight:800;color:${done ? "var(--success)" : "var(--text-muted)"};">${done ? "DONE" : "PLAY"}</span>
      </div>`;
  }).join("");

  loadModuleDoubts(current.dbModuleId);
}

async function toggleLessonComplete() {
  if (!authToken) {
    openAuthModal("login");
    notify("Sign in to save lesson progress.", "ok");
    return;
  }
  const course = allCourses.find(c => c.id === activeCourseId) || allCourses[0];
  if (!course) return;
  const lesson = getCourseLessons(course)[activeLessonIndex];
  if (!lesson || !lesson.dbModuleId) return;

  try {
    const res = await apiFetch(`/api/courses/modules/${lesson.dbModuleId}/toggle-complete`, { method: "POST" });
    if (res.completed) completedModuleIds.add(lesson.dbModuleId);
    else completedModuleIds.delete(lesson.dbModuleId);
    renderClassroom();
    notify(res.completed ? "Module marked complete in DB!" : "Module unchecked.", "ok");
  } catch (err) {
    notify("Could not update progress: " + err.message, "error");
  }
}

function nextLesson() {
  const course = allCourses.find(c => c.id === activeCourseId) || allCourses[0];
  if (!course) return;
  const lessons = getCourseLessons(course);
  activeLessonIndex = (activeLessonIndex + 1) % lessons.length;
  renderClassroom();
}

async function claimCertificate(courseId) {
  if (!authToken) {
    openAuthModal("login");
    return;
  }
  try {
    const cert = await apiFetch(`/api/courses/${courseId}/certificate`);
    document.getElementById("certStudentName").textContent = (currentUser && currentUser.fullName) || cert.studentEmail;
    document.getElementById("certCourseTitle").textContent = `${cert.courseTitle} (${cert.level})`;
    document.getElementById("certMeta").textContent =
      `Credential ID: ${cert.certificateCode} • Issued on ${new Date(cert.issuedAt).toLocaleDateString()}`;
    document.getElementById("certModal").classList.remove("hidden");
  } catch (err) {
    notify(err.message, "error");
  }
}

/* DOUBT FORUM */
async function loadModuleDoubts(moduleId) {
  const listEl = document.getElementById("doubtsList");
  const badgeEl = document.getElementById("doubtCountBadge");
  if (!moduleId) return;
  try {
    const doubts = await apiFetch(`/api/courses/modules/${moduleId}/doubts`);
    const items = Array.isArray(doubts) ? doubts : [];
    badgeEl.textContent = `${items.length} Question${items.length === 1 ? "" : "s"}`;
    if (!items.length) {
      listEl.innerHTML = `<p style="color:var(--text-muted);font-size:0.88rem;">No doubts posted on this module yet. Be the first to ask!</p>`;
      return;
    }
    listEl.innerHTML = items.map(d => `
      <div style="padding:0.9rem;border-radius:10px;background:var(--surface-alt);border:1px solid var(--border);margin-bottom:0.75rem;">
        <div style="font-size:0.76rem;color:var(--text-muted);margin-bottom:0.25rem;">Asked by <strong>${d.askedByEmail}</strong></div>
        <div style="font-weight:700;font-size:0.94rem;margin-bottom:0.5rem;">Q: ${d.question}</div>
        ${d.answer
          ? `<div style="padding:0.65rem 0.8rem;border-radius:8px;background:var(--success-bg);color:var(--ink);font-size:0.88rem;">
               <strong>Verified Answer (${d.answeredByEmail}):</strong> ${d.answer}
             </div>`
          : `<div style="display:flex;gap:0.5rem;margin-top:0.4rem;">
               <input id="reply-${d.id}" type="text" placeholder="Write an answer..." style="margin-bottom:0;font-size:0.84rem;" />
               <button class="btn btn-outline" style="white-space:nowrap;" onclick="replyToDoubt(${d.id})">Reply</button>
             </div>`
        }
      </div>`).join("");
  } catch (err) {
    listEl.innerHTML = `<p style="color:var(--danger);font-size:0.86rem;">Could not load doubts: ${err.message}</p>`;
  }
}

async function handleAskDoubt(e) {
  e.preventDefault();
  if (!authToken) {
    openAuthModal("login");
    notify("Sign in to post a doubt.", "ok");
    return;
  }
  const course = allCourses.find(c => c.id === activeCourseId) || allCourses[0];
  const current = getCourseLessons(course)[activeLessonIndex];
  if (!current || !current.dbModuleId) return;

  const input = document.getElementById("doubtInput");
  try {
    await apiFetch(`/api/courses/modules/${current.dbModuleId}/doubts`, {
      method: "POST",
      body: JSON.stringify({ question: input.value })
    });
    input.value = "";
    notify("Doubt posted to module Q&A!", "ok");
    await loadModuleDoubts(current.dbModuleId);
  } catch (err) {
    notify("Could not post doubt: " + err.message, "error");
  }
}

async function replyToDoubt(doubtId) {
  if (!authToken) {
    openAuthModal("login");
    notify("Sign in to reply to doubts.", "ok");
    return;
  }
  const replyInput = document.getElementById(`reply-${doubtId}`);
  if (!replyInput || !replyInput.value.trim()) return;
  try {
    await apiFetch(`/api/courses/doubts/${doubtId}/answer`, {
      method: "POST",
      body: JSON.stringify({ answer: replyInput.value })
    });
    notify("Answer posted & student notified!", "ok");
    const course = allCourses.find(c => c.id === activeCourseId) || allCourses[0];
    const current = getCourseLessons(course)[activeLessonIndex];
    await loadModuleDoubts(current.dbModuleId);
  } catch (err) {
    notify("Reply failed: " + err.message, "error");
  }
}

function renderMyLearning() {
  document.getElementById("mlEnrolledCount").textContent = enrolledIds.size;
  document.getElementById("mlLessonsDone").textContent = completedModuleIds.size;
  loadQuizStats();

  const container = document.getElementById("myLearningList");
  const myCourses = allCourses.filter(c => enrolledIds.has(c.id));

  if (!myCourses.length) {
    container.innerHTML = `
      <div class="panel-card" style="grid-column:1/-1;text-align:center;padding:2.2rem;">
        <h3>You haven't enrolled in any courses yet</h3>
        <p style="color:var(--text-muted);margin:0.5rem 0 1rem;">Enroll in a batch from the catalog to unlock your dashboard and certificate track.</p>
        <button class="btn btn-primary" onclick="navigate('explore')">Explore Courses</button>
      </div>`;
    return;
  }

  container.innerHTML = myCourses.map((c, idx) => {
    const lessons = getCourseLessons(c);
    const done = lessons.filter(l => completedModuleIds.has(l.dbModuleId)).length;
    const pct = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
    const certBtn = pct === 100
      ? `<button class="btn btn-enrolled" style="width:100%;margin-top:0.5rem;" onclick="claimCertificate(${c.id})">&#127942; View Completion Certificate</button>`
      : "";
    return `
      <article class="course-card">
        <div class="course-thumb thumb-${idx % 4}">
          <div class="thumb-top">
            <span class="chip-dark">${c.level || "TRACK"}</span>
            <span class="chip-dark">${pct}% DONE</span>
          </div>
          <span style="font-size:0.78rem;font-weight:700;">ENROLLED STUDENT TRACK</span>
        </div>
        <div class="course-body">
          <div>
            <h3 class="course-title">${c.title}</h3>
            <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
            <p style="font-size:0.8rem;color:var(--text-muted);">${done} of ${lessons.length} modules completed</p>
          </div>
          <div>
            <button class="btn btn-primary" style="width:100%;" onclick="openClassroom(${c.id})">Resume Classroom</button>
            ${certBtn}
          </div>
        </div>
      </article>`;
  }).join("");
}

/* DATABASE-BACKED QUIZZES */
async function loadQuizzes() {
  try {
    quizBank = await apiFetch("/api/courses/quizzes");
    const topics = Object.keys(quizBank);
    if (topics.length && (!activeQuizTopic || !quizBank[activeQuizTopic])) {
      activeQuizTopic = topics[0];
    }
    renderQuiz();
  } catch (err) {
    document.getElementById("quizBody").innerHTML =
      `<p style="color:var(--danger);">Could not load quizzes: ${err.message}</p>`;
  }
}

function renderQuiz() {
  const topics = Object.keys(quizBank);
  if (!topics.length) return;

  document.getElementById("quizTopicPills").innerHTML = topics.map(t => {
    const safe = t.replace(/'/g, "\\'");
    return `<button class="pill ${activeQuizTopic === t ? "active" : ""}" onclick="activeQuizTopic='${safe}';quizAnswers={};renderQuiz()">${t}</button>`;
  }).join("");

  const questions = quizBank[activeQuizTopic] || [];
  document.getElementById("quizHeaderTitle").textContent = `${activeQuizTopic} Practice Set`;

  let correctCount = 0;
  questions.forEach((item, qIdx) => {
    if (quizAnswers[qIdx] === item.answer) correctCount++;
  });
  document.getElementById("quizScoreBadge").textContent = `Score: ${correctCount} / ${questions.length}`;

  document.getElementById("quizBody").innerHTML = questions.map((item, qIdx) => {
    const chosen = quizAnswers[qIdx];
    const answered = chosen !== undefined;
    return `
      <div style="margin-bottom:1.4rem;padding-bottom:1.2rem;border-bottom:1px solid var(--border);">
        <p style="font-weight:700;margin-bottom:0.75rem;">Q${qIdx + 1}. ${item.q}</p>
        ${item.options.map((opt, oIdx) => {
          let cls = "quiz-option";
          if (answered) {
            if (oIdx === item.answer) cls += " correct";
            else if (oIdx === chosen) cls += " wrong";
          }
          return `<button class="${cls}" onclick="quizAnswers[${qIdx}]=${oIdx};renderQuiz()">${opt}</button>`;
        }).join("")}
        ${answered ? `<p style="font-size:0.84rem;color:var(--ink-soft);background:var(--surface-alt);padding:0.65rem 0.85rem;border-radius:8px;margin-top:0.5rem;"><strong>Explanation:</strong> ${item.exp}</p>` : ""}
      </div>`;
  }).join("");
}

async function submitQuizAttempt() {
  if (!authToken) {
    openAuthModal("login");
    notify("Sign in to save your quiz score.", "ok");
    return;
  }
  const questions = quizBank[activeQuizTopic] || [];
  if (!questions.length) return;
  let score = 0;
  questions.forEach((item, idx) => {
    if (quizAnswers[idx] === item.answer) score++;
  });
  try {
    await apiFetch("/api/courses/quizzes/submit", {
      method: "POST",
      body: JSON.stringify({ topic: activeQuizTopic, score, total: questions.length })
    });
    notify(`Saved score (${score}/${questions.length}) to your profile!`, "ok");
    await loadQuizStats();
  } catch (err) {
    notify("Failed to save score: " + err.message, "error");
  }
}

async function enrollCourse(courseId) {
  if (!authToken) {
    openAuthModal("login");
    notify("Please sign in as a student to enroll.", "ok");
    return;
  }
  try {
    await apiFetch("/api/courses/enroll", {
      method: "POST",
      body: JSON.stringify({ courseId: Number(courseId) })
    });
    await loadMyEnrollments();
    updateUI();
    notify("Enrolled! Service-to-service notification dispatched.", "ok");
    setTimeout(() => loadNotifications(), 600);
  } catch (err) {
    notify("Enrollment failed: " + err.message, "error");
  }
}

/* Dynamic Module Builder in Educator Studio */
function initStudioModules() {
  const container = document.getElementById("studioModulesContainer");
  if (!container) return;
  container.innerHTML = "";
  addStudioModuleRow("Module 1: Core Architecture & Setup", "https://www.youtube.com/embed/9SGDpanrc8U", "Foundations, domain boundaries, and initial setup.");
  addStudioModuleRow("Module 2: Production API & Security", "https://www.youtube.com/embed/7Q17ubqLfaM", "JWT authentication, DTO validation, and integration testing.");
}

function addStudioModuleRow(title = "", videoUrl = "", summary = "") {
  const container = document.getElementById("studioModulesContainer");
  const idx = container.children.length + 1;
  const row = document.createElement("div");
  row.className = "studio-mod-row";
  row.style.cssText = "padding:0.9rem;border:1px solid var(--border);border-radius:10px;background:var(--surface-alt);margin-bottom:0.75rem;";
  row.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
      <strong style="font-size:0.84rem;color:var(--primary);">Chapter #${idx}</strong>
      <button type="button" class="btn btn-ghost" style="padding:0.2rem 0.5rem;font-size:0.78rem;" onclick="this.closest('.studio-mod-row').remove()">Remove</button>
    </div>
    <div class="form-2col">
      <div>
        <label>Module Title</label>
        <input class="mod-title" type="text" value="${title}" placeholder="Module title" required />
      </div>
      <div>
        <label>Video Lecture URL (YouTube / Embed)</label>
        <input class="mod-video" type="text" value="${videoUrl}" placeholder="https://www.youtube.com/watch?v=..." />
      </div>
    </div>
    <label>Lecture Notes / Summary</label>
    <input class="mod-summary" type="text" value="${summary}" placeholder="Key concepts covered in this lecture" style="margin-bottom:0;" />
  `;
  container.appendChild(row);
}

async function handleCreateCourse(e) {
  e.preventDefault();
  const rows = [...document.querySelectorAll(".studio-mod-row")];
  const modules = rows.map((row, idx) => ({
    title: row.querySelector(".mod-title").value.trim(),
    orderIndex: idx + 1,
    summary: row.querySelector(".mod-summary").value.trim(),
    videoUrl: row.querySelector(".mod-video").value.trim()
  })).filter(m => m.title);

  try {
    await apiFetch("/api/courses", {
      method: "POST",
      body: JSON.stringify({
        title: document.getElementById("courseTitle").value,
        level: document.getElementById("courseLevel").value,
        description: document.getElementById("courseDesc").value,
        status: "PUBLISHED",
        modules
      })
    });
    document.getElementById("courseTitle").value = "";
    document.getElementById("courseDesc").value = "";
    initStudioModules();
    notify("New video course published to catalog!", "ok");
    await loadCourses();
    if (isStaffUser()) await loadAdminOverview();
    navigate("admin");
  } catch (err) {
    notify("Failed to publish course: " + err.message, "error");
  }
}

async function loadNotifications() {
  const container = document.getElementById("notifContainer");
  if (!authToken) {
    container.innerHTML = `<p style="color:var(--text-muted);">Sign in to load your notifications.</p>`;
    return;
  }
  try {
    const items = await apiFetch("/api/notifications/me");
    const list = Array.isArray(items) ? items : [];
    document.getElementById("badgeNotifs").textContent = list.length;
    if (!list.length) {
      container.innerHTML = `<p style="color:var(--text-muted);">No notifications yet.</p>`;
      return;
    }
    container.innerHTML = list.map(n => `
      <div class="notif-item">
        <div class="notif-icon">&#128276;</div>
        <div>
          <strong style="display:block;font-size:0.95rem;">${n.title}</strong>
          <span style="color:var(--text-muted);font-size:0.86rem;">${n.message}</span>
        </div>
      </div>`).join("");
  } catch (err) {
    container.innerHTML = `<p style="color:var(--danger);">Could not load notifications: ${err.message}</p>`;
  }
}

function renderProfile() {
  const card = document.getElementById("profileDetailsCard");
  if (!card) return;
  if (!currentUser) {
    card.innerHTML = `
      <h3>Guest Session</h3>
      <p style="color:var(--text-muted);margin:0.5rem 0 1rem;">Sign in as a Student or Educator to view and edit your profile.</p>
      <button class="btn btn-primary" onclick="openAuthModal('login')">Sign In Now</button>`;
    return;
  }
  const roles = getCleanRoles().join(", ") || "STUDENT";
  card.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
      <div>
        <h3>${currentUser.fullName || "SkillBridge Member"}</h3>
        <span style="font-size:0.84rem;color:var(--text-muted);">${currentUser.email} &bull; Role: <strong>${roles}</strong></span>
      </div>
      <button class="btn btn-outline" onclick="logout()">Sign Out</button>
    </div>
    <form onsubmit="handleUpdateProfile(event)">
      <div class="form-2col">
        <div>
          <label>Full Name</label>
          <input id="profFullName" type="text" value="${currentUser.fullName || ""}" required />
        </div>
        <div>
          <label>Phone Number</label>
          <input id="profPhone" type="text" value="${currentUser.phone || ""}" placeholder="+91 98765 43210" />
        </div>
      </div>
      <label>Bio / Engineering Focus</label>
      <textarea id="profBio" rows="2" placeholder="Tell instructors or peers about your learning goals...">${currentUser.bio || ""}</textarea>
      <button type="submit" class="btn btn-primary">Save Profile Changes</button>
    </form>`;
}

async function handleUpdateProfile(e) {
  e.preventDefault();
  try {
    currentUser = await apiFetch("/api/users/me", {
      method: "PATCH",
      body: JSON.stringify({
        fullName: document.getElementById("profFullName").value,
        phone: document.getElementById("profPhone").value,
        bio: document.getElementById("profBio").value
      })
    });
    updateUI();
    notify("Profile updated in database!", "ok");
  } catch (err) {
    notify("Could not update profile: " + err.message, "error");
  }
}
  const roles = getCleanRoles().join(", ") || "STUDENT";
  card.innerHTML = `
    <h3 style="margin-bottom:0.75rem;">${currentUser.fullName || "SkillBridge Member"}</h3>
    <p style="color:var(--text-muted);margin-bottom:0.35rem;"><strong>Email:</strong> ${currentUser.email}</p>
    <p style="color:var(--text-muted);margin-bottom:1rem;"><strong>Assigned Roles:</strong> ${roles}</p>
    <button class="btn btn-outline" onclick="logout()">Sign Out</button>`;


document.getElementById("globalSearch").addEventListener("input", () => {
  if (activeView !== "explore") navigate("explore");
  renderCourses();
});

document.getElementById("classroomCourseSelect").addEventListener("change", (e) => {
  activeCourseId = Number(e.target.value);
  activeLessonIndex = 0;
  renderClassroom();
});

initStudioModules();
checkGateway();
loadCourses();
loadQuizzes();
syncSession();
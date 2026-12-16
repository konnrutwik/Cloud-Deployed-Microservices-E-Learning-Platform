const API_BASE = window.location.port === "3000" ? "" : "http://localhost:8080";
let authToken = localStorage.getItem("sb_token") || "";
let currentUser = null;
let allCourses = [];
let activeView = "explore";
let activeCategory = "All";
let activeLevel = "ALL";
let enrolledIds = new Set();
let completedLessons = new Set(JSON.parse(localStorage.getItem("sb_lessons_done") || "[]"));
let activeCourseId = null;
let activeLessonIndex = 0;
let toastTimer = null;

const QUIZ_BANK = {
  "Spring Boot & Java 21": [
    {
      q: "Which annotation executes a method automatically right before a JPA entity is inserted into MySQL?",
      options: ["@PrePersist", "@PostLoad", "@Transient", "@Scheduled"],
      answer: 0,
      exp: "@PrePersist runs right before EntityManager.persist(), making it ideal for setting createdAt / enrolledAt timestamps."
    },
    {
      q: "In SkillBridge's microservices setup, which component routes and secures incoming API traffic?",
      options: ["MySQL 8", "API Gateway (port 8080)", "Nginx static cache", "Hibernate L2 cache"],
      answer: 1,
      exp: "The API Gateway routes /api/auth/**, /api/courses/**, and /api/notifications/** to downstream services."
    }
  ],
  "Docker & Cloud Architecture": [
    {
      q: "Why does SkillBridge use three separate schemas (skillbridge_auth, skillbridge_course, skillbridge_notif)?",
      options: ["To avoid SQL indexes", "Database-per-service isolation and loose coupling", "Because MySQL limits tables per DB", "To disable foreign keys"],
      answer: 1,
      exp: "Isolating schemas per microservice prevents tight schema coupling and lets services scale independently."
    },
    {
      q: "How does the Nginx frontend container avoid browser CORS errors when calling microservices?",
      options: ["By disabling HTTPS", "By reverse-proxying /api/ directly to api-gateway:8080", "By running Java inside Nginx", "By using JSONP"],
      answer: 1,
      exp: "Same-origin reverse proxying in Nginx forwards /api/ traffic internally across the Docker network."
    }
  ]
};

let activeQuizTopic = Object.keys(QUIZ_BANK)[0];
let quizAnswers = {};

function notify(msg, type = "ok") {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.className = `toast ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 4000);
}

function navigate(view) {
  activeView = view;
  const views = ["explore", "my-learning", "classroom", "practice", "notifications", "studio", "profile"];
  views.forEach(v => {
    const sec = document.getElementById(`view-${v}`);
    const btn = document.getElementById(`nav-${v}`);
    if (sec) sec.classList.toggle("hidden", v !== view);
    if (btn) btn.classList.toggle("active", v === view);
  });
  window.location.hash = `#/${view}`;
  if (view === "my-learning") renderMyLearning();
  if (view === "classroom") renderClassroom();
  if (view === "practice") renderQuiz();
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
    notify("Signed in to SkillBridge!", "ok");
  } catch (err) {
    notify("Login failed: " + err.message, "error");
  }
}

function logout() {
  authToken = "";
  currentUser = null;
  enrolledIds.clear();
  localStorage.removeItem("sb_token");
  updateUI();
  notify("Signed out.", "ok");
}

async function syncSession() {
  if (!authToken) {
    updateUI();
    return;
  }
  try {
    currentUser = await apiFetch("/api/users/me");
    await loadMyEnrollments();
    updateUI();
    await loadNotifications();
  } catch {
    logout();
  }
}

async function loadMyEnrollments() {
  if (!authToken) return;
  try {
    const mine = await apiFetch("/api/courses/enrolled/me");
    enrolledIds = new Set((Array.isArray(mine) ? mine : []).map(c => c.id));
  } catch {
    // Non-student roles may receive 403 on /enrolled/me
  }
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
  const isStaff = roles.includes("ADMIN") || roles.includes("REVIEWER");
  document.getElementById("nav-studio").classList.toggle("hidden", !isStaff);

  if (loggedIn) {
    const primaryRole = roles[0] || "STUDENT";
    document.getElementById("userChip").textContent = `${currentUser.fullName || currentUser.email} (${primaryRole})`;
  }
  document.getElementById("badgeEnrolled").textContent = enrolledIds.size;
  document.getElementById("heroEnrolled").textContent = enrolledIds.size;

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
    const enrollBtn = isEnrolled
      ? `<button class="btn btn-enrolled" onclick="openClassroom(${c.id})">&#10003; Enrolled</button>`
      : `<button class="btn btn-primary" onclick="enrollCourse(${c.id})">Enroll Now</button>`;

    return `
      <article class="course-card">
        <div class="course-thumb thumb-${idx % 4}">
          <div class="thumb-top">
            <span class="chip-dark">${modCount} MODULES</span>
            <span class="chip-dark">${c.level || "INTERMEDIATE"}</span>
          </div>
          <span style="font-size:0.76rem;font-weight:700;">BATCH #${c.id} &bull; LIVE + RECORDED</span>
        </div>
        <div class="course-body">
          <div>
            <h3 class="course-title">${c.title}</h3>
            <p class="course-desc">${c.description || "Production-grade software engineering batch."}</p>
          </div>
          <div class="course-actions">
            <button class="btn btn-outline" onclick="openClassroom(${c.id})">Open Classroom</button>
            ${enrollBtn}
          </div>
        </div>
      </article>`;
  }).join("");
}

function openClassroom(courseId) {
  activeCourseId = courseId;
  activeLessonIndex = 0;
  navigate("classroom");
}

function getCourseLessons(course) {
  if (course && Array.isArray(course.modules) && course.modules.length > 0) {
    return [...course.modules]
      .sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0))
      .map((m, idx) => ({
        id: `${course.id}-mod-${m.id || idx + 1}`,
        module: `MODULE ${m.orderIndex || idx + 1}`,
        title: m.title,
        duration: `${20 + idx * 8} mins`,
        summary: m.summary || "Hands-on architectural walkthrough and implementation lab.",
        notes: `${m.summary || ""} — Covered inside ${course.title} (${course.level || "INTERMEDIATE"}).`
      }));
  }
  const title = course ? course.title : "SkillBridge Track";
  return [
    {
      id: `${course.id}-1`,
      module: "MODULE 1 • FOUNDATIONS",
      title: `Architecture & Setup for ${title}`,
      duration: "22 mins",
      summary: "Project scaffolding, domain boundaries, and configuration profiles.",
      notes: `Core architecture walkthrough for ${title}.`
    }
  ];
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
  const current = lessons[activeLessonIndex] || lessons[0];
  const doneCount = lessons.filter(l => completedLessons.has(l.id)).length;
  const pct = Math.round((doneCount / lessons.length) * 100);

  document.getElementById("classCourseTitle").textContent = course.title;
  document.getElementById("classCourseMeta").textContent = `${course.level || "INTERMEDIATE"} • ${lessons.length} Syllabus Modules`;
  document.getElementById("lessonModuleTag").textContent = current.module;
  document.getElementById("lessonDurationTag").textContent = `${current.duration.toUpperCase()} • HD LECTURE`;
  document.getElementById("lessonActiveTitle").textContent = current.title;
  document.getElementById("lessonActiveSummary").textContent = current.summary;
  document.getElementById("lessonNotesBody").textContent = current.notes;

  const isDone = completedLessons.has(current.id);
  document.getElementById("markCompleteBtn").textContent = isDone ? "Completed (Undo)" : "Mark Lesson Complete";
  document.getElementById("classProgressPct").textContent = `${pct}% Complete`;
  document.getElementById("classProgressFill").style.width = `${pct}%`;

  document.getElementById("lessonList").innerHTML = lessons.map((l, idx) => {
    const done = completedLessons.has(l.id);
    return `
      <div class="lesson-item ${idx === activeLessonIndex ? "active" : ""}" onclick="activeLessonIndex=${idx};renderClassroom()">
        <div>
          <div style="font-size:0.72rem;font-weight:700;color:var(--primary);">${l.module}</div>
          <div style="font-size:0.88rem;font-weight:700;">${idx + 1}. ${l.title}</div>
          <div style="font-size:0.76rem;color:var(--text-muted);">${l.duration}</div>
        </div>
        <span style="font-weight:800;color:${done ? "var(--success)" : "var(--text-muted)"};">${done ? "DONE" : "PLAY"}</span>
      </div>`;
  }).join("");
}

function toggleLessonComplete() {
  const course = allCourses.find(c => c.id === activeCourseId) || allCourses[0];
  if (!course) return;
  const lesson = getCourseLessons(course)[activeLessonIndex];
  if (completedLessons.has(lesson.id)) completedLessons.delete(lesson.id);
  else completedLessons.add(lesson.id);
  localStorage.setItem("sb_lessons_done", JSON.stringify([...completedLessons]));
  renderClassroom();
}

function nextLesson() {
  const course = allCourses.find(c => c.id === activeCourseId) || allCourses[0];
  if (!course) return;
  const lessons = getCourseLessons(course);
  activeLessonIndex = (activeLessonIndex + 1) % lessons.length;
  renderClassroom();
}

function renderMyLearning() {
  document.getElementById("mlEnrolledCount").textContent = enrolledIds.size;
  document.getElementById("mlLessonsDone").textContent = completedLessons.size;

  const container = document.getElementById("myLearningList");
  const myCourses = allCourses.filter(c => enrolledIds.has(c.id));

  if (!myCourses.length) {
    container.innerHTML = `
      <div class="panel-card" style="grid-column:1/-1;text-align:center;padding:2.2rem;">
        <h3>You haven't enrolled in any courses yet</h3>
        <p style="color:var(--text-muted);margin:0.5rem 0 1rem;">Sign in as a student and enroll in a batch to unlock your dashboard.</p>
        <button class="btn btn-primary" onclick="navigate('explore')">Explore Courses</button>
      </div>`;
    return;
  }

  container.innerHTML = myCourses.map((c, idx) => {
    const lessons = getCourseLessons(c);
    const done = lessons.filter(l => completedLessons.has(l.id)).length;
    const pct = Math.round((done / lessons.length) * 100);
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
          <button class="btn btn-primary" style="width:100%;" onclick="openClassroom(${c.id})">Resume Classroom</button>
        </div>
      </article>`;
  }).join("");
}

function renderQuiz() {
  const topics = Object.keys(QUIZ_BANK);
  document.getElementById("quizTopicPills").innerHTML = topics.map(t =>
    `<button class="pill ${activeQuizTopic === t ? "active" : ""}" onclick="activeQuizTopic='${t}';quizAnswers={};renderQuiz()">${t}</button>`
  ).join("");

  const questions = QUIZ_BANK[activeQuizTopic];
  document.getElementById("quizHeaderTitle").textContent = `${activeQuizTopic} Practice Set`;

  let correctCount = 0;
  questions.forEach((item, qIdx) => {
    if (quizAnswers[qIdx] === item.answer) correctCount++;
  });
  document.getElementById("quizScoreBadge").textContent = `Score: ${correctCount} / ${questions.length}`;
  if (Object.keys(quizAnswers).length > 0) {
    document.getElementById("mlQuizAvg").textContent = `${Math.round((correctCount / questions.length) * 100)}%`;
  }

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

    const course = allCourses.find(c => c.id === courseId);
    if (currentUser && currentUser.email) {
      await apiFetch("/api/notifications", {
        method: "POST",
        body: JSON.stringify({
          recipientEmail: currentUser.email,
          title: "Course Enrollment Confirmed",
          message: `You are now enrolled in ${course ? course.title : "Course #" + courseId}.`
        })
      }).catch(() => {});
    }
    notify("Enrolled! Synced with database.", "ok");
    await loadNotifications();
  } catch (err) {
    notify("Enrollment failed: " + err.message, "error");
  }
}

async function handleCreateCourse(e) {
  e.preventDefault();
  try {
    await apiFetch("/api/courses", {
      method: "POST",
      body: JSON.stringify({
        title: document.getElementById("courseTitle").value,
        level: document.getElementById("courseLevel").value,
        description: document.getElementById("courseDesc").value,
        status: "PUBLISHED",
        modules: [
          { title: "Module 1: Core Architecture & Setup", orderIndex: 1, summary: "Project foundations and service contracts." },
          { title: "Module 2: Production API & Security", orderIndex: 2, summary: "Validation, JWT auth, and integration testing." }
        ]
      })
    });
    document.getElementById("courseTitle").value = "";
    document.getElementById("courseDesc").value = "";
    notify("New course + modules published!", "ok");
    await loadCourses();
    navigate("explore");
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
      <p style="color:var(--text-muted);margin:0.5rem 0 1rem;">Sign in as a Student or Educator to view your profile.</p>
      <button class="btn btn-primary" onclick="openAuthModal('login')">Sign In Now</button>`;
    return;
  }
  const roles = getCleanRoles().join(", ") || "STUDENT";
  card.innerHTML = `
    <h3 style="margin-bottom:0.75rem;">${currentUser.fullName || "SkillBridge Member"}</h3>
    <p style="color:var(--text-muted);margin-bottom:0.35rem;"><strong>Email:</strong> ${currentUser.email}</p>
    <p style="color:var(--text-muted);margin-bottom:1rem;"><strong>Assigned Roles:</strong> ${roles}</p>
    <button class="btn btn-outline" onclick="logout()">Sign Out</button>`;
}

document.getElementById("globalSearch").addEventListener("input", () => {
  if (activeView !== "explore") navigate("explore");
  renderCourses();
});

document.getElementById("classroomCourseSelect").addEventListener("change", (e) => {
  activeCourseId = Number(e.target.value);
  activeLessonIndex = 0;
  renderClassroom();
});

checkGateway();
loadCourses();
syncSession();
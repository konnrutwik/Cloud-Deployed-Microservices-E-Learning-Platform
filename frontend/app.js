const API_BASE = window.location.port === "3000" ? "" : "http://localhost:8080";
let authToken = localStorage.getItem("sb_token") || "";
let currentUser = null;

function notify(msg, type = "") {
  const el = document.getElementById("banner");
  el.textContent = msg;
  el.className = "status-banner" + (type ? " " + type : "");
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
  const badge = document.getElementById("gatewayStatus");
  try {
    const res = await fetch(API_BASE + "/actuator/health");
    const data = await res.json();
    badge.textContent = `Gateway: ${data.status || "UP"}`;
  } catch {
    badge.textContent = "Gateway: Offline";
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
    notify("Account registered! You can now sign in.", "ok");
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
    await syncSession();
    notify("Signed in successfully.", "ok");
  } catch (err) {
    notify("Login failed: " + err.message, "error");
  }
}

function logout() {
  authToken = "";
  currentUser = null;
  localStorage.removeItem("sb_token");
  updateUI();
  notify("Logged out.");
}

async function syncSession() {
  if (!authToken) {
    updateUI();
    return;
  }
  try {
    currentUser = await apiFetch("/api/users/me");
    updateUI();
    await loadNotifications();
  } catch {
    logout();
  }
}

function updateUI() {
  const loggedIn = Boolean(currentUser);
  document.getElementById("authSection").classList.toggle("hidden", loggedIn);
  document.getElementById("logoutBtn").classList.toggle("hidden", !loggedIn);
  document.getElementById("notifPanel").classList.toggle("hidden", !loggedIn);

  const role = currentUser && (currentUser.role || (Array.isArray(currentUser.roles) && currentUser.roles[0])) || "";
  const isStaff = String(role).includes("ADMIN") || String(role).includes("REVIEWER");
  document.getElementById("createCoursePanel").classList.toggle("hidden", !isStaff);

  document.getElementById("userLabel").textContent = loggedIn
    ? `${currentUser.fullName || currentUser.email} (${role})`
    : "Not signed in";
  loadCourses();
}

async function loadCourses() {
  const container = document.getElementById("coursesList");
  try {
    const courses = await apiFetch("/api/courses");
    const list = Array.isArray(courses) ? courses : (courses && courses.content) || [];
    if (!list.length) {
      container.innerHTML = "<p style='color:#94a3b8'>No courses published yet. Sign in as ADMIN or REVIEWER to add one.</p>";
      return;
    }
    container.innerHTML = list.map(c => `
      <div class="card">
        <div>
          <span class="badge">${c.category || "Course"}</span>
          <h3 style="margin-top:0.5rem;">${c.title}</h3>
          <p>${c.description || ""}</p>
        </div>
        ${authToken ? `<button onclick="enrollCourse(${c.id})">Enroll</button>` : ""}
      </div>
    `).join("");
  } catch (err) {
    container.innerHTML = `<p style='color:#fca5a5'>Failed to load courses: ${err.message}</p>`;
  }
}

async function handleCreateCourse(e) {
  e.preventDefault();
  try {
    await apiFetch("/api/courses", {
      method: "POST",
      body: JSON.stringify({
        title: document.getElementById("courseTitle").value,
        category: document.getElementById("courseCategory").value,
        description: document.getElementById("courseDesc").value,
        published: true
      })
    });
    notify("Course published!", "ok");
    await loadCourses();
  } catch (err) {
    notify("Failed to publish course: " + err.message, "error");
  }
}

async function enrollCourse(courseId) {
  try {
    await apiFetch(`/api/courses/${courseId}/enroll`, { method: "POST" });
    if (currentUser && currentUser.email) {
      await apiFetch("/api/notifications", {
        method: "POST",
        body: JSON.stringify({
          recipientEmail: currentUser.email,
          title: "Enrollment Confirmed",
          message: `You enrolled in course #${courseId}.`
        })
      }).catch(() => {});
    }
    notify(`Enrolled in course #${courseId}!`, "ok");
    await loadNotifications();
  } catch (err) {
    notify("Enrollment failed: " + err.message, "error");
  }
}

async function loadNotifications() {
  if (!authToken) return;
  const container = document.getElementById("notifList");
  try {
    const items = await apiFetch("/api/notifications/me");
    const list = Array.isArray(items) ? items : [];
    if (!list.length) {
      container.innerHTML = "<p style='color:#94a3b8'>No notifications yet.</p>";
      return;
    }
    container.innerHTML = list.map(n => `
      <div class="card">
        <div>
          <h3>${n.title}</h3>
          <p>${n.message}</p>
        </div>
      </div>
    `).join("");
  } catch (err) {
    container.innerHTML = `<p style='color:#fca5a5'>Could not load notifications: ${err.message}</p>`;
  }
}

checkGateway();
syncSession();
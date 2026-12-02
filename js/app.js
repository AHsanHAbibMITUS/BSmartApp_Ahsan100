
const TASKS_KEY = "bsmart_dashboard_tasks_v1";
const STUDY_KEY = "bsmart_dashboard_study_v1";
const THEME_KEY = "bsmart_dashboard_theme_v1";

const $ = (selector) => document.querySelector(selector);

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.warn(`Could not read ${key} from localStorage.`, error);
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    showToast("Could not save data in this browser.");
  }
}

function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function makeId() {
  return window.crypto && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

let tasks = readStorage(TASKS_KEY, []);
let studyLog = readStorage(STUDY_KEY, {});
let toastTimeout;

function showToast(message) {
  const toast = $("#toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimeout);

  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}

// DATE, TIME AND GREETING

function updateDateAndGreeting() {
  const now = new Date();
  const hour = now.getHours();

  let greeting = "Welcome back";

  if (hour < 12) greeting = "Good morning";
  else if (hour < 17) greeting = "Good afternoon";
  else greeting = "Good evening";

  $("#greetingText").textContent =
    `${greeting} — ready to make progress?`;

  $("#todayDate").textContent =
    new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric"
    }).format(now);

  $("#footerYear").textContent = now.getFullYear();

  const clock = new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });

  $("#liveClock").textContent = clock.format(now);
}

// STUDY TIME

function getTodayStudyMinutes() {
  return Number(studyLog[localDateKey()] || 0);
}

// DASHBOARD STATISTICS

function updateStats() {
  const completed = tasks.filter(
    (task) => task.completed
  ).length;

  const total = tasks.length;

  const taskPercent = total
    ? Math.round((completed / total) * 100)
    : 0;

  const minutes = getTodayStudyMinutes();

  const studyPercent = Math.min(
    100,
    Math.round((minutes / 120) * 100)
  );

  $("#tasksStat").textContent = `${completed}/${total}`;

  $("#studyHoursStat").textContent =
    minutes >= 60
      ? `${Math.floor(minutes / 60)}h ${minutes % 60}m`
      : `${minutes}m`;

  $("#dailyProgressStat").textContent =
    `${taskPercent}%`;

  $("#tasksProgressBar").style.width =
    `${taskPercent}%`;

  $("#dailyProgressBar").style.width =
    `${taskPercent}%`;

  $("#studyProgressBar").style.width =
    `${studyPercent}%`;
}

// TASK DUE DATE

function formatDueDate(dateString) {
  if (!dateString) return "No due date";

  const due = new Date(`${dateString}T00:00:00`);

  if (Number.isNaN(due.getTime())) {
    return "No due date";
  }

  const today = localDateKey();

  if (dateString === today) return "Due today";

  if (dateString < today) return "Overdue";

  return `Due ${
    new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric"
    }).format(due)
  }`;
}

// DISPLAY TASKS

function renderTasks() {
  const list = $("#taskList");

  const incomplete = tasks.filter(
    (task) => !task.completed
  );

  const completed = tasks.filter(
    (task) => task.completed
  );

  const visibleTasks = [
    ...incomplete,
    ...completed
  ].slice(0, 6);

  $("#taskCountLabel").textContent =
    `${incomplete.length} task${incomplete.length === 1 ? "" : "s"} remaining`;

  if (!visibleTasks.length) {
    list.innerHTML = `
      <div class="empty-state">
        <span class="empty-state-icon">✦</span>
        <strong>Your task list is clear</strong>
        <p>Add a task to turn your plans into progress.</p>
        <button class="text-button" id="emptyAddTaskButton">
          Create your first task →
        </button>
      </div>
    `;
    return;
  }

  list.innerHTML = "";

  visibleTasks.forEach((task) => {
    const item = document.createElement("div");

    item.className =
      `task-item${task.completed ? " completed" : ""}`;

    const checkbox = document.createElement("input");

    checkbox.className = "task-check";
    checkbox.type = "checkbox";
    checkbox.checked = Boolean(task.completed);

    checkbox.setAttribute(
      "aria-label",
      `Mark ${task.title} as ${task.completed ? "incomplete" : "complete"}`
    );

    checkbox.addEventListener("change", () => {
      toggleTask(task.id);
    });

    const main = document.createElement("div");
    main.className = "task-item-main";

    const title = document.createElement("span");
    title.className = "task-item-title";
    title.textContent = task.title;

    const meta = document.createElement("div");
    meta.className = "task-item-meta";

    const category = document.createElement("span");
    category.className = "task-category";
    category.textContent = task.category || "Other";

    const due = document.createElement("span");
    due.textContent = formatDueDate(task.dueDate);

    meta.append(category, due);
    main.append(title, meta);

    const remove = document.createElement("button");

    remove.className = "task-delete";
    remove.type = "button";
    remove.textContent = "×";
    remove.title = "Delete task";

    remove.setAttribute(
      "aria-label",
      `Delete ${task.title}`
    );

    remove.addEventListener("click", () => {
      deleteTask(task.id);
    });

    item.append(checkbox, main, remove);

    list.append(item);
  });
}

// SAVE TASKS

function saveTasks() {
  writeStorage(TASKS_KEY, tasks);

  renderTasks();
  updateStats();
  updateNotifications();
}

// ADD TASK

function addTask(title, category, dueDate) {
  tasks.unshift({
    id: makeId(),
    title: title.trim(),
    category,
    dueDate,
    completed: false,
    createdAt: new Date().toISOString()
  });

  saveTasks();

  showToast("Task added to your list.");
}

// COMPLETE / INCOMPLETE TASK

function toggleTask(id) {
  tasks = tasks.map((task) =>
    task.id === id
      ? { ...task, completed: !task.completed }
      : task
  );

  saveTasks();

  showToast("Task list updated.");
}

// DELETE TASK

function deleteTask(id) {
  tasks = tasks.filter(
    (task) => task.id !== id
  );

  saveTasks();

  showToast("Task deleted.");
}

// TASK MODAL

function openTaskModal() {
  $("#taskModal").hidden = false;

  $("#taskDueDate").value = localDateKey();

  $("#taskTitle").focus();
}

function closeTaskModal() {
  $("#taskModal").hidden = true;

  $("#taskForm").reset();
}

// NOTIFICATIONS

function updateNotifications() {
  const incomplete = tasks.filter(
    (task) => !task.completed
  );

  const today = localDateKey();

  const overdue = incomplete.filter(
    (task) => task.dueDate && task.dueDate < today
  ).length;

  const dueToday = incomplete.filter(
    (task) => task.dueDate === today
  ).length;

  const dot = $("#notificationDot");
  const content = $("#notificationContent");

  dot.style.display =
    overdue || dueToday ? "block" : "none";

  if (!overdue && !dueToday) {
    content.textContent =
      "You're all caught up. No overdue tasks or tasks due today.";

    return;
  }

  content.innerHTML = "";

  if (overdue) {
    const item = document.createElement("div");

    item.className = "notification-item";

    item.textContent =
      `You have ${overdue} overdue task${overdue === 1 ? "" : "s"}.`;

    content.append(item);
  }

  if (dueToday) {
    const item = document.createElement("div");

    item.className = "notification-item";

    item.textContent =
      `${dueToday} task${dueToday === 1 ? "" : "s"} due today.`;

    content.append(item);
  }
}

// WEEKLY STUDY CHART

function renderWeeklyChart() {
  const chart = $("#weeklyChart");

  chart.innerHTML = "";

  const days = [];

  for (let offset = 6; offset >= 0; offset--) {
    const date = new Date();

    date.setDate(date.getDate() - offset);

    const key = localDateKey(date);

    days.push({
      key,
      label: new Intl.DateTimeFormat("en-US", {
        weekday: "short"
      }).format(date),

      minutes: Number(studyLog[key] || 0)
    });
  }

  const maxMinutes = Math.max(
    60,
    ...days.map((day) => day.minutes)
  );

  const totalMinutes = days.reduce(
    (sum, day) => sum + day.minutes,
    0
  );

  $("#weeklySummary").textContent =
    totalMinutes
      ? `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m of focus time recorded this week.`
      : "Complete a focus session and your weekly study activity will appear here.";

  days.forEach((day) => {
    const column = document.createElement("div");

    column.className = "chart-day";

    const value = document.createElement("strong");

    value.textContent =
      day.minutes ? `${day.minutes}m` : "—";

    const track = document.createElement("div");

    track.className = "chart-bar-track";

    const bar = document.createElement("div");

    bar.className = "chart-bar";

    const height = day.minutes
      ? Math.max(5, (day.minutes / maxMinutes) * 100)
      : 3;

    bar.style.height = `${height}%`;

    bar.title =
      `${day.label}: ${day.minutes} study minutes`;

    track.append(bar);

    const label = document.createElement("span");

    label.textContent = day.label;

    column.append(value, track, label);

    chart.append(column);
  });
}

// POMODORO FOCUS TIMER

const FOCUS_SECONDS = 25 * 60;

let remainingSeconds = FOCUS_SECONDS;
let timerInterval = null;
let timerEndAt = null;

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");

  const secs = (seconds % 60)
    .toString()
    .padStart(2, "0");

  return `${mins}:${secs}`;
}

// TIMER DISPLAY

function renderTimer() {
  $("#timerDisplay").textContent =
    formatTime(remainingSeconds);

  const progress =
    (FOCUS_SECONDS - remainingSeconds) / FOCUS_SECONDS;

  const degrees = Math.max(
    0,
    Math.min(360, progress * 360)
  );

  $("#timerRing").style.background =
    `conic-gradient(#9d8aff 0deg, #62baff ${degrees}deg, rgba(255,255,255,.08) ${degrees}deg)`;
}

// TIMER STATUS

function setTimerStatus(status, caption) {
  $("#focusStatus").innerHTML =
    `<i></i>${status}`;

  $("#timerCaption").textContent = caption;
}

// STOP TIMER

function stopTimerInterval() {
  if (timerInterval) {
    clearInterval(timerInterval);
  }

  timerInterval = null;
}

// TIMER COUNTDOWN

function tickTimer() {
  remainingSeconds = Math.max(
    0,
    Math.ceil((timerEndAt - Date.now()) / 1000)
  );

  renderTimer();

  if (remainingSeconds <= 0) {
    stopTimerInterval();

    timerEndAt = null;

    studyLog[localDateKey()] =
      Number(studyLog[localDateKey()] || 0) + 25;

    writeStorage(STUDY_KEY, studyLog);

    updateStats();
    renderWeeklyChart();

    $("#timerStartButton").textContent =
      "▶ Start again";

    setTimerStatus(
      "COMPLETED",
      "Great work — session complete"
    );

    showToast(
      "Focus session complete! 25 minutes added to today's study time."
    );
  }
}

// START / PAUSE TIMER

function startOrPauseTimer() {
  if (timerInterval) {
    remainingSeconds = Math.max(
      0,
      Math.ceil((timerEndAt - Date.now()) / 1000)
    );

    stopTimerInterval();

    timerEndAt = null;

    $("#timerStartButton").textContent =
      "▶ Resume focus";

    setTimerStatus(
      "PAUSED",
      "Take a short breath"
    );

    renderTimer();

    return;
  }

  if (remainingSeconds <= 0) {
    remainingSeconds = FOCUS_SECONDS;
  }

  timerEndAt =
    Date.now() + remainingSeconds * 1000;

  $("#timerStartButton").textContent =
    "Ⅱ Pause";

  setTimerStatus(
    "FOCUSING",
    "Stay with your task"
  );

  timerInterval = setInterval(tickTimer, 250);

  tickTimer();
}

// RESET TIMER

function resetTimer() {
  stopTimerInterval();

  timerEndAt = null;

  remainingSeconds = FOCUS_SECONDS;

  $("#timerStartButton").textContent =
    "▶ Start focus";

  setTimerStatus(
    "READY",
    "Pomodoro session"
  );

  renderTimer();
}

// DASHBOARD SEARCH

function setupSearch() {
  const search = $("#dashboardSearch");

  const cards = [
    ...document.querySelectorAll(".tool-card")
  ];

  search.addEventListener("input", () => {
    const query = search.value.trim().toLowerCase();

    let visible = 0;

    cards.forEach((card) => {
      const text =
        `${card.innerText} ${card.dataset.search || ""}`.toLowerCase();

      const matches =
        !query || text.includes(query);

      card.hidden = !matches;

      if (matches) visible++;
    });

    $("#searchEmpty").hidden = visible !== 0;
  });

  document.addEventListener("keydown", (event) => {

    // Press / to search

    if (
      event.key === "/" &&
      !["INPUT", "TEXTAREA", "SELECT"].includes(
        document.activeElement.tagName
      )
    ) {
      event.preventDefault();

      search.focus();
    }

    // Press Escape

    if (event.key === "Escape") {
      closeTaskModal();

      $("#notificationPanel").hidden = true;

      $("#notificationButton").setAttribute(
        "aria-expanded",
        "false"
      );

      closeMobileSidebar();
    }
  });
}

// MOBILE SIDEBAR

function closeMobileSidebar() {
  $("#sidebar").classList.remove("open");

  $("#sidebarOverlay").classList.remove("show");
}

// DARK / LIGHT THEME

function setupTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);

  if (savedTheme === "light") {
    document.body.classList.add("light-theme");
  }

  $("#themeButton").addEventListener("click", () => {

    document.body.classList.toggle("light-theme");

    const theme =
      document.body.classList.contains("light-theme")
        ? "light"
        : "dark";

    localStorage.setItem(THEME_KEY, theme);

    showToast(
      `${theme === "light" ? "Light" : "Dark"} theme enabled.`
    );
  });
}

// ALL BUTTON EVENTS

function setupEvents() {

  // Explore button

  $("#exploreButton").addEventListener("click", () => {
    $("#toolsSection").scrollIntoView({
      behavior: "smooth"
    });
  });

  // Add task buttons

  $("#addTaskButton").addEventListener(
    "click",
    openTaskModal
  );

  $("#heroAddTaskButton").addEventListener(
    "click",
    openTaskModal
  );

  $("#emptyAddTaskButton")?.addEventListener(
    "click",
    openTaskModal
  );

  $("#taskList").addEventListener("click", (event) => {
    if (event.target.id === "emptyAddTaskButton") {
      openTaskModal();
    }
  });

  // Close task modal

  $("#closeTaskModal").addEventListener(
    "click",
    closeTaskModal
  );

  $("#cancelTaskModal").addEventListener(
    "click",
    closeTaskModal
  );

  $("#taskModal").addEventListener("click", (event) => {
    if (event.target === $("#taskModal")) {
      closeTaskModal();
    }
  });

  // Task form submit

  $("#taskForm").addEventListener("submit", (event) => {
    event.preventDefault();

    const title = $("#taskTitle").value.trim();

    if (!title) {
      $("#taskTitle").focus();
      return;
    }

    addTask(
      title,
      $("#taskCategory").value,
      $("#taskDueDate").value
    );

    closeTaskModal();
  });

  // Focus timer buttons

  $("#timerStartButton").addEventListener(
    "click",
    startOrPauseTimer
  );

  $("#timerResetButton").addEventListener(
    "click",
    resetTimer
  );

  // Notifications

  $("#notificationButton").addEventListener("click", () => {
    const panel = $("#notificationPanel");

    panel.hidden = !panel.hidden;

    $("#notificationButton").setAttribute(
      "aria-expanded",
      String(!panel.hidden)
    );
  });

  document.addEventListener("click", (event) => {
    if (!event.target.closest(".notification-wrap")) {

      $("#notificationPanel").hidden = true;

      $("#notificationButton").setAttribute(
        "aria-expanded",
        "false"
      );
    }
  });

  // Mobile menu

  $("#mobileMenuButton").addEventListener("click", () => {

    $("#sidebar").classList.add("open");

    $("#sidebarOverlay").classList.add("show");
  });

  $("#sidebarOverlay").addEventListener(
    "click",
    closeMobileSidebar
  );

  document.querySelectorAll(
    ".sidebar-nav .nav-link"
  ).forEach((link) => {

    link.addEventListener(
      "click",
      closeMobileSidebar
    );
  });
}

// INITIALIZE DASHBOARD

function initDashboard() {

  updateDateAndGreeting();

  setInterval(updateDateAndGreeting, 30000);

  renderTasks();

  updateStats();

  updateNotifications();

  renderWeeklyChart();

  renderTimer();

  setupSearch();

  setupTheme();

  setupEvents();
}

// RUN AFTER HTML LOADS

document.addEventListener(
  "DOMContentLoaded",
  initDashboard
);

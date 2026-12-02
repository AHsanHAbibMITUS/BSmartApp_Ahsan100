const NOTES_KEY = "bsmart_notes_v1";
const GOALS_KEY = "bsmart_goals_v1";
const TASKS_KEY = "bsmart_dashboard_tasks_v1";

document.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  const tool = params.get("tool") || "notes";

  // Highlight active sidebar link
  document.querySelectorAll(".sidebar-nav .nav-link").forEach((link) => {
    if (link.dataset.tool === tool) {
      link.classList.add("active");
    }
  });

  const container = document.getElementById("featureContainer");
  const titleEl = document.getElementById("featureTitle");
  const eyebrowEl = document.getElementById("featureEyebrow");

  if (tool === "notes") {
    eyebrowEl.textContent = "CAPTURE YOUR IDEAS";
    titleEl.textContent = "My Notes";
    renderNotesApp(container);
  } else if (tool === "tasks") {
    eyebrowEl.textContent = "STAY PRODUCTIVE";
    titleEl.textContent = "All Tasks";
    renderAllTasksApp(container);
  } else if (tool === "goals") {
    eyebrowEl.textContent = "PERSONAL GROWTH";
    titleEl.textContent = "My Goals";
    renderGoalsApp(container);
  } else if (tool === "ai") {
    eyebrowEl.textContent = "SMART COMPANION";
    titleEl.textContent = "AI Assistant";
    renderAiPlaceholder(container);
  } else {
    eyebrowEl.textContent = "WORKSPACE";
    titleEl.textContent = "All Tools";
    renderAllToolsHub(container);
  }
});

// ================= 1. MY NOTES FEATURE =================
function renderNotesApp(container) {
  let notes = readStorage(NOTES_KEY, []);

  container.innerHTML = `
    <div class="panel" style="padding: 22px; margin-bottom: 20px;">
      <h2 style="margin: 0 0 14px; font-size: 16px;">Create a New Note</h2>
      <input id="noteTitle" class="form-input" type="text" placeholder="Note title..." style="margin-bottom: 10px;">
      <textarea id="noteBody" class="form-input" rows="4" placeholder="Write your thoughts, formulas, or ideas here..." style="padding: 12px; resize: vertical; font-family: inherit;"></textarea>
      <div style="margin-top: 12px; display: flex; justify-content: flex-end;">
        <button id="saveNoteBtn" class="primary-button">Save Note <span>→</span></button>
      </div>
    </div>

    <div class="section-heading" style="margin-bottom: 14px;">
      <h2>Saved Notes (<span id="noteCount">0</span>)</h2>
    </div>
    <div id="notesGrid" class="tools-grid"></div>
  `;

  const renderList = () => {
    const grid = document.getElementById("notesGrid");
    document.getElementById("noteCount").textContent = notes.length;

    if (!notes.length) {
      grid.innerHTML = `<p style="color: var(--muted); font-size: 12px;">No notes saved yet. Write your first note above!</p>`;
      return;
    }

    grid.innerHTML = notes.map((note) => `
      <article class="tool-card" style="display: flex; flex-direction: column; justify-content: space-between;">
        <div>
          <div class="tool-card-top">
            <span class="tool-icon" style="--icon-color: #f3a2ce;">▧</span>
            <button class="task-delete" data-id="${note.id}" title="Delete note">×</button>
          </div>
          <h3 style="margin-top: 12px; font-size: 14px;">${escapeHTML(note.title)}</h3>
          <p style="margin-top: 6px; white-space: pre-wrap; font-size: 11px;">${escapeHTML(note.body)}</p>
        </div>
        <span style="display: block; margin-top: 14px; color: var(--muted-2); font-size: 9px;">${note.date}</span>
      </article>
    `).join("");

    grid.querySelectorAll(".task-delete").forEach((btn) => {
      btn.addEventListener("click", () => {
        notes = notes.filter((n) => n.id !== btn.dataset.id);
        writeStorage(NOTES_KEY, notes);
        renderList();
        showSharedToast("Note deleted.");
      });
    });
  };

  document.getElementById("saveNoteBtn").addEventListener("click", () => {
    const title = document.getElementById("noteTitle").value.trim();
    const body = document.getElementById("noteBody").value.trim();
    if (!title && !body) return showSharedToast("Please write something first.");

    notes.unshift({
      id: Date.now().toString(),
      title: title || "Untitled Note",
      body,
      date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    });

    writeStorage(NOTES_KEY, notes);
    document.getElementById("noteTitle").value = "";
    document.getElementById("noteBody").value = "";
    renderList();
    showSharedToast("Note saved!");
  });

  renderList();
}

// ================= 2. ALL TASKS FEATURE =================
function renderAllTasksApp(container) {
  let tasks = readStorage(TASKS_KEY, []);

  container.innerHTML = `
    <div class="panel" style="padding: 22px;">
      <div class="panel-heading" style="margin-bottom: 15px;">
        <h2>Your Complete Task List (${tasks.length})</h2>
        <a href="index.html" class="small-outline-button">+ Add from Dashboard</a>
      </div>
      <div id="fullTaskList"></div>
    </div>
  `;

  const listEl = document.getElementById("fullTaskList");
  if (!tasks.length) {
    listEl.innerHTML = `<p style="color: var(--muted); font-size: 12px;">No tasks found.</p>`;
    return;
  }

  listEl.innerHTML = tasks.map((t) => `
    <div class="task-item ${t.completed ? "completed" : ""}">
      <input type="checkbox" class="task-check" data-id="${t.id}" ${t.completed ? "checked" : ""}>
      <div class="task-item-main">
        <span class="task-item-title">${escapeHTML(t.title)}</span>
        <div class="task-item-meta">
          <span class="task-category">${escapeHTML(t.category || "Other")}</span>
          <span>${t.dueDate || "No due date"}</span>
        </div>
      </div>
    </div>
  `).join("");

  listEl.querySelectorAll(".task-check").forEach((box) => {
    box.addEventListener("change", () => {
      tasks = tasks.map((t) => t.id === box.dataset.id ? { ...t, completed: !t.completed } : t);
      writeStorage(TASKS_KEY, tasks);
      renderAllTasksApp(container);
      showSharedToast("Task updated.");
    });
  });
}

// ================= 3. MY GOALS FEATURE =================
function renderGoalsApp(container) {
  let goals = readStorage(GOALS_KEY, []);

  container.innerHTML = `
    <div class="panel" style="padding: 22px; margin-bottom: 20px;">
      <h2 style="margin: 0 0 12px; font-size: 16px;">Add a New Goal</h2>
      <div style="display: flex; gap: 10px; flex-wrap: wrap;">
        <input id="goalInput" class="form-input" style="flex: 1; min-width: 220px;" placeholder="e.g. Complete 30 Days of JavaScript">
        <button id="addGoalBtn" class="primary-button">Add Goal <span>→</span></button>
      </div>
    </div>
    <div id="goalsList" class="tools-grid"></div>
  `;

  const renderGoals = () => {
    const list = document.getElementById("goalsList");
    if (!goals.length) {
      list.innerHTML = `<p style="color: var(--muted); font-size: 12px;">No goals set yet. Add one above!</p>`;
      return;
    }

    list.innerHTML = goals.map((g) => `
      <div class="stat-card">
        <div class="stat-top">
          <span class="stat-icon stat-icon-green">◎</span>
          <button class="task-delete" data-id="${g.id}">×</button>
        </div>
        <h3 style="margin: 12px 0 6px; font-size: 14px;">${escapeHTML(g.title)}</h3>
        <p class="stat-description">Progress: ${g.progress}%</p>
        <div class="mini-progress" style="margin-bottom: 12px;">
          <span style="width: ${g.progress}%;"></span>
        </div>
        <button class="small-outline-button inc-goal" data-id="${g.id}">+10% Progress</button>
      </div>
    `).join("");

    list.querySelectorAll(".inc-goal").forEach((btn) => {
      btn.addEventListener("click", () => {
        goals = goals.map((g) => g.id === btn.dataset.id ? { ...g, progress: Math.min(100, g.progress + 10) } : g);
        writeStorage(GOALS_KEY, goals);
        renderGoals();
      });
    });

    list.querySelectorAll(".task-delete").forEach((btn) => {
      btn.addEventListener("click", () => {
        goals = goals.filter((g) => g.id !== btn.dataset.id);
        writeStorage(GOALS_KEY, goals);
        renderGoals();
      });
    });
  };

  document.getElementById("addGoalBtn").addEventListener("click", () => {
    const val = document.getElementById("goalInput").value.trim();
    if (!val) return;
    goals.unshift({ id: Date.now().toString(), title: val, progress: 0 });
    writeStorage(GOALS_KEY, goals);
    document.getElementById("goalInput").value = "";
    renderGoals();
    showSharedToast("Goal added!");
  });

  renderGoals();
}

// ================= 4. AI & ALL TOOLS PLACEHOLDERS =================
function renderAiPlaceholder(container) {
  container.innerHTML = `
    <div class="panel" style="padding: 25px; max-width: 720px;">
      <span class="nav-badge" style="margin: 0 0 10px; display: inline-block;">BETA</span>
      <h2 style="margin: 0 0 8px;">BSmart AI Assistant</h2>
      <p style="color: var(--muted); font-size: 12px; margin-bottom: 18px;">
        Connect your Gemini API backend to chat here. For now, test the UI below:
      </p>
      <div id="aiChatBox" style="min-height: 160px; padding: 14px; border: 1px solid var(--line); border-radius: 12px; margin-bottom: 12px; font-size: 12px; color: var(--muted);">
        ✦ Hello! How can I help with your study or tasks today?
      </div>
      <div style="display: flex; gap: 10px;">
        <input id="aiPrompt" class="form-input" placeholder="Ask something...">
        <button id="aiSendBtn" class="primary-button">Send</button>
      </div>
    </div>
  `;

  document.getElementById("aiSendBtn").addEventListener("click", () => {
    const input = document.getElementById("aiPrompt");
    const box = document.getElementById("aiChatBox");
    if (!input.value.trim()) return;
    box.innerHTML += `<div style="margin-top: 10px; color: var(--text);"><strong>You:</strong> ${escapeHTML(input.value)}</div>`;
    box.innerHTML += `<div style="margin-top: 6px; color: #a99aff;"><strong>AI:</strong> Backend API not connected yet. Connect Gemini API in step 4!</div>`;
    input.value = "";
  });
}

function renderAllToolsHub(container) {
  container.innerHTML = `
    <div class="tools-grid">
      <a class="tool-card tool-notes" href="feature.html?tool=notes"><h3>My Notes</h3><p>Write and save quick notes.</p></a>
      <a class="tool-card tool-goals" href="feature.html?tool=goals"><h3>My Goals</h3><p>Track your personal milestones.</p></a>
      <a class="tool-card tool-study" href="feature.html?tool=tasks"><h3>All Tasks</h3><p>Manage all your pending tasks.</p></a>
      <a class="tool-card tool-ai" href="feature.html?tool=ai"><h3>AI Assistant</h3><p>Smart AI guidance.</p></a>
    </div>
  `;
}

// Security helper to prevent XSS in user inputs
function escapeHTML(str) {
  return str.replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));
}
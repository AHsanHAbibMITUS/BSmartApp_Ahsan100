const SKILLS_KEY = "bsmart_career_skills_v1";
const APPS_KEY = "bsmart_career_apps_v1";

document.addEventListener("DOMContentLoaded", () => {
  let skills = readStorage(SKILLS_KEY, []);
  let apps = readStorage(APPS_KEY, []);

  // --- SKILLS ---
  const renderSkills = () => {
    const list = document.getElementById("skillsList");
    if (!skills.length) {
      list.innerHTML = `<p style="color: var(--muted); font-size: 11px;">No skills added yet.</p>`;
      return;
    }

    list.innerHTML = skills.map((s) => `
      <div class="task-item ${s.mastered ? "completed" : ""}">
        <input type="checkbox" class="task-check skill-check" data-id="${s.id}" ${s.mastered ? "checked" : ""}>
        <div class="task-item-main">
          <span class="task-item-title">${escapeHTML(s.name)}</span>
          <div class="task-item-meta">
            <span class="task-category">${s.mastered ? "Mastered" : "Learning"}</span>
          </div>
        </div>
        <button class="task-delete del-skill" data-id="${s.id}">×</button>
      </div>
    `).join("");

    list.querySelectorAll(".skill-check").forEach((box) => {
      box.addEventListener("change", () => {
        skills = skills.map((s) => s.id === box.dataset.id ? { ...s, mastered: !s.mastered } : s);
        writeStorage(SKILLS_KEY, skills);
        renderSkills();
      });
    });

    list.querySelectorAll(".del-skill").forEach((btn) => {
      btn.addEventListener("click", () => {
        skills = skills.filter((s) => s.id !== btn.dataset.id);
        writeStorage(SKILLS_KEY, skills);
        renderSkills();
      });
    });
  };

  document.getElementById("addSkillBtn").addEventListener("click", () => {
    const val = document.getElementById("skillInput").value.trim();
    if (!val) return;
    skills.unshift({ id: Date.now().toString(), name: val, mastered: false });
    writeStorage(SKILLS_KEY, skills);
    document.getElementById("skillInput").value = "";
    renderSkills();
    showSharedToast("Skill added!");
  });

  // --- APPLICATIONS ---
  const renderApps = () => {
    const list = document.getElementById("appsList");
    if (!apps.length) {
      list.innerHTML = `<p style="color: var(--muted); font-size: 11px;">No applications tracked yet.</p>`;
      return;
    }

    list.innerHTML = apps.map((a) => `
      <div class="task-item">
        <div class="task-item-main">
          <span class="task-item-title">${escapeHTML(a.role)}</span>
          <div class="task-item-meta">
            <span class="task-category">${escapeHTML(a.status)}</span>
            <span>${a.date}</span>
          </div>
        </div>
        <button class="task-delete del-app" data-id="${a.id}">×</button>
      </div>
    `).join("");

    list.querySelectorAll(".del-app").forEach((btn) => {
      btn.addEventListener("click", () => {
        apps = apps.filter((a) => a.id !== btn.dataset.id);
        writeStorage(APPS_KEY, apps);
        renderApps();
      });
    });
  };

  document.getElementById("addAppBtn").addEventListener("click", () => {
    const role = document.getElementById("companyInput").value.trim();
    const status = document.getElementById("appStatus").value;
    if (!role) return;

    apps.unshift({
      id: Date.now().toString(),
      role,
      status,
      date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })
    });
    writeStorage(APPS_KEY, apps);
    document.getElementById("companyInput").value = "";
    renderApps();
    showSharedToast("Application added!");
  });

  renderSkills();
  renderApps();
});

function escapeHTML(str) {
  return str.replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));
}
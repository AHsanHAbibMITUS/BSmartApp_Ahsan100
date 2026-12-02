const THEME_KEY = "bsmart_dashboard_theme_v1";
const USER_PROFILE_KEY = "bsmart_user_profile_v1";

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    showSharedToast("Could not save data in this browser.");
  }
}

let sharedToastTimeout;
function showSharedToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(sharedToastTimeout);
  sharedToastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}

function applyUserProfile() {
  const profile = readStorage(USER_PROFILE_KEY, {
    name: "BSmart User",
    tagline: "Personal workspace"
  });
  const initial = (profile.name || "B").trim().charAt(0).toUpperCase();

  document.querySelectorAll(".avatar").forEach((el) => {
    el.textContent = initial;
  });

  const sidebarName = document.querySelector(".sidebar-user-copy strong");
  const sidebarTag = document.querySelector(".sidebar-user-copy span");
  if (sidebarName) sidebarName.textContent = profile.name;
  if (sidebarTag) sidebarTag.textContent = profile.tagline;
}

function injectGlobalHomeButton() {
  const path = window.location.pathname.toLowerCase();
  if (path.endsWith("/index.html") || path.endsWith("/login.html")) return;

  const topbarActions = document.querySelector(".topbar-actions");
  if (!topbarActions || document.getElementById("globalHomeBtn")) return;

  const homeBtn = document.createElement("a");
  homeBtn.id = "globalHomeBtn";
  homeBtn.href = "index.html";
  homeBtn.className = "small-outline-button";
  homeBtn.title = "Back to Dashboard";
  homeBtn.innerHTML = `<span>⌂</span> Home`;

  topbarActions.prepend(homeBtn);
}

function initSharedLayout() {
  injectGlobalHomeButton();
  applyUserProfile();

  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === "light") {
    document.body.classList.add("light-theme");
  }

  const themeBtn = document.getElementById("themeButton");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      document.body.classList.toggle("light-theme");
      const theme = document.body.classList.contains("light-theme") ? "light" : "dark";
      localStorage.setItem(THEME_KEY, theme);
      showSharedToast(`${theme === "light" ? "Light" : "Dark"} theme enabled.`);
    });
  }

  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");
  const mobileBtn = document.getElementById("mobileMenuButton");

  const closeSidebar = () => {
    sidebar?.classList.remove("open");
    overlay?.classList.remove("show");
  };

  mobileBtn?.addEventListener("click", () => {
    sidebar?.classList.add("open");
    overlay?.classList.add("show");
  });

  overlay?.addEventListener("click", closeSidebar);

  const yearEl = document.getElementById("footerYear");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
}

document.addEventListener("DOMContentLoaded", initSharedLayout);
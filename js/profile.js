const PROFILE_KEY = "bsmart_user_profile_v1";

document.addEventListener("DOMContentLoaded", () => {
  const profile = readStorage(PROFILE_KEY, {
    name: "BSmart User",
    tagline: "Personal workspace"
  });

  const nameInput = document.getElementById("userNameInput");
  const tagInput = document.getElementById("userTagInput");
  const previewName = document.getElementById("profilePreviewName");
  const previewTag = document.getElementById("profilePreviewTag");
  const previewAvatar = document.getElementById("profilePreviewAvatar");

  const updatePreview = (name, tag) => {
    previewName.textContent = name || "BSmart User";
    previewTag.textContent = tag || "Personal workspace";
    previewAvatar.textContent = (name || "B").trim().charAt(0).toUpperCase();
  };

  nameInput.value = profile.name;
  tagInput.value = profile.tagline;
  updatePreview(profile.name, profile.tagline);

  document.getElementById("profileForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const newName = nameInput.value.trim() || "BSmart User";
    const newTag = tagInput.value.trim() || "Personal workspace";

    writeStorage(PROFILE_KEY, { name: newName, tagline: newTag });
    updatePreview(newName, newTag);
    if (typeof applyUserProfile === "function") applyUserProfile();
    showSharedToast("Profile updated across all pages!");
  });

  // Backup all localStorage data as JSON file
  document.getElementById("exportDataBtn").addEventListener("click", () => {
    const backup = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.startsWith("bsmart_")) backup[k] = localStorage.getItem(k);
    }
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bsmart-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showSharedToast("Backup file downloaded!");
  });
});
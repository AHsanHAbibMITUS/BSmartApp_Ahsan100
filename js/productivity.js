const FILE_DATABASE_NAME = "bsmart_productivity_files";
const FILE_STORE_NAME = "files";
const TEXT_PREVIEW_LIMIT = 1024 * 1024;

const todayLabel = document.getElementById("today-label");
const pageStatus = document.getElementById("page-status");
const optionCards = document.querySelectorAll(".option-card[data-option]");
const fileInput = document.getElementById("file-input");
const fileList = document.getElementById("file-list");
const fileStatus = document.getElementById("file-status");
const fileDialog = document.getElementById("file-dialog");
const fileDialogTitle = document.getElementById("file-dialog-title");
const filePreview = document.getElementById("file-preview");
const fileNote = document.getElementById("file-note");
const dialogStatus = document.getElementById("dialog-status");
const downloadFile = document.getElementById("download-file");

let fileDatabase;
let activeFile;
let activeObjectUrl;

if (fileInput) {
  fileInput.disabled = true;
}

if (todayLabel) {
  todayLabel.textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  }).format(new Date());
}

optionCards.forEach((card) => {
  card.addEventListener("click", () => {
    optionCards.forEach((optionCard) => {
      optionCard.setAttribute("aria-pressed", "false");
    });

    card.setAttribute("aria-pressed", "true");

    const title = card.querySelector(".option-title");
    if (pageStatus && title) {
      pageStatus.textContent = `${title.textContent.trim()} selected.`;
    }
  });
});

const backButton = document.getElementById("back-button");
if (backButton) {
  backButton.addEventListener("click", () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = "index.html";
    }
  });
}

function openFileDatabase() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error("This browser does not support local file storage."));
      return;
    }

    const request = window.indexedDB.open(FILE_DATABASE_NAME, 1);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(FILE_STORE_NAME)) {
        database.createObjectStore(FILE_STORE_NAME, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open local file storage."));
    request.onblocked = () => reject(new Error("Close other BSmart tabs and try again."));
  });
}

function runFileRequest(mode, operation) {
  return new Promise((resolve, reject) => {
    let result;
    let transaction;

    try {
      transaction = fileDatabase.transaction(FILE_STORE_NAME, mode);
      const request = operation(transaction.objectStore(FILE_STORE_NAME));

      request.onsuccess = () => {
        result = request.result;
      };
      request.onerror = () => {
        reject(request.error || new Error("Could not access the saved files."));
      };
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () => {
        reject(transaction.error || new Error("Could not complete the file operation."));
      };
      transaction.onabort = () => {
        reject(transaction.error || new Error("The file operation was cancelled."));
      };
    } catch (error) {
      if (transaction) {
        transaction.abort();
      }
      reject(error);
    }
  });
}

function createFileId() {
  if (window.crypto && window.crypto.randomUUID) {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function formatFileSize(bytes) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  const units = ["KB", "MB", "GB", "TB"];
  let size = bytes / 1024;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }
  return `${size.toFixed(1)} ${units[unitIndex]}`;
}

function setFileStatus(message) {
  if (fileStatus) {
    fileStatus.textContent = message;
  }
}

async function getSavedFiles() {
  return runFileRequest("readonly", (store) => store.getAll());
}

async function refreshFileList() {
  const files = await getSavedFiles();
  files.sort((first, second) => second.addedAt - first.addedAt);
  fileList.replaceChildren();

  if (!files.length) {
    const emptyMessage = document.createElement("li");
    emptyMessage.className = "file-empty";
    emptyMessage.textContent = "No files added yet.";
    fileList.append(emptyMessage);
    return;
  }

  files.forEach((file) => {
    const item = document.createElement("li");
    item.className = "file-item";

    const details = document.createElement("div");
    details.className = "file-item-details";

    const name = document.createElement("h3");
    name.className = "file-item-name";
    name.textContent = file.name;

    const metadata = document.createElement("p");
    metadata.className = "file-item-meta";
    const fileType = file.type || "File type not identified";
    metadata.textContent = `${formatFileSize(file.size)} · ${fileType}${file.notes ? " · Notes saved" : ""}`;
    details.append(name, metadata);

    const actions = document.createElement("div");
    actions.className = "file-item-actions";

    const openButton = document.createElement("button");
    openButton.className = "file-action-button";
    openButton.type = "button";
    openButton.dataset.action = "open";
    openButton.dataset.fileId = file.id;
    openButton.textContent = "Open";

    const deleteButton = document.createElement("button");
    deleteButton.className = "file-action-button";
    deleteButton.type = "button";
    deleteButton.dataset.action = "delete";
    deleteButton.dataset.fileId = file.id;
    deleteButton.textContent = "Remove";

    actions.append(openButton, deleteButton);
    item.append(details, actions);
    fileList.append(item);
  });
}

function showPreviewMessage(message) {
  const text = document.createElement("p");
  text.textContent = message;
  filePreview.replaceChildren(text);
}

function isTextFile(file) {
  const extension = file.name.split(".").pop().toLowerCase();
  const textExtensions = [
    "c", "cc", "cpp", "css", "csv", "html", "htm", "java", "js",
    "json", "log", "md", "py", "rtf", "sql", "svg", "ts", "tsx",
    "txt", "xml", "yaml", "yml"
  ];
  return file.type.startsWith("text/") ||
    file.type === "application/json" ||
    file.type === "application/xml" ||
    textExtensions.includes(extension);
}

async function renderFilePreview(file) {
  const type = file.type.toLowerCase();
  const extension = file.name.split(".").pop().toLowerCase();

  if (type === "application/pdf" || extension === "pdf") {
    const frame = document.createElement("iframe");
    frame.title = `Preview of ${file.name}`;
    frame.src = activeObjectUrl;
    filePreview.replaceChildren(frame);
    return;
  }

  if (type.startsWith("image/") && type !== "image/svg+xml") {
    const image = document.createElement("img");
    image.src = activeObjectUrl;
    image.alt = file.name;
    filePreview.replaceChildren(image);
    return;
  }

  if (type.startsWith("audio/") || type.startsWith("video/")) {
    const media = document.createElement(type.startsWith("audio/") ? "audio" : "video");
    media.controls = true;
    media.src = activeObjectUrl;
    filePreview.replaceChildren(media);
    return;
  }

  if (isTextFile(file)) {
    const previewBlob = file.blob.slice(0, TEXT_PREVIEW_LIMIT);
    const content = await previewBlob.text();
    const preview = document.createElement("pre");
    preview.textContent = content;
    if (file.size > TEXT_PREVIEW_LIMIT) {
      preview.textContent += "\n\n[Preview limited to the first 1 MB. Download the file to read the rest.]";
    }
    filePreview.replaceChildren(preview);
    return;
  }

  showPreviewMessage("This file type cannot be previewed in the browser. Download it to open it with a compatible app. You can still save notes for it here.");
}

async function openSavedFile(fileId) {
  try {
    const file = await runFileRequest("readonly", (store) => store.get(fileId));
    if (!file) {
      throw new Error("This file could not be found in local storage.");
    }

    releaseActiveObjectUrl();
    activeFile = file;
    activeObjectUrl = URL.createObjectURL(file.blob);
    fileDialogTitle.textContent = file.name;
    fileNote.value = file.notes || "";
    dialogStatus.textContent = "";
    downloadFile.href = activeObjectUrl;
    downloadFile.download = file.name;
    await renderFilePreview(file);
    fileDialog.showModal();
  } catch (error) {
    activeFile = null;
    releaseActiveObjectUrl();
    setFileStatus(`Could not open file: ${error.message}`);
  }
}

function releaseActiveObjectUrl() {
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }
}

async function saveActiveNote() {
  if (!activeFile) {
    return;
  }

  const updatedFile = { ...activeFile, notes: fileNote.value };
  try {
    await runFileRequest("readwrite", (store) => store.put(updatedFile));
    activeFile = updatedFile;
    dialogStatus.textContent = "Notes saved with this file.";
  } catch (error) {
    dialogStatus.textContent = `Could not save notes: ${error.message}`;
    return;
  }

  try {
    await refreshFileList();
  } catch (error) {
    setFileStatus(`Notes were saved, but the file list could not be refreshed: ${error.message}`);
  }
}

async function addSelectedFiles() {
  const selectedFiles = Array.from(fileInput.files || []);
  if (!selectedFiles.length) {
    return;
  }

  let savedCount = 0;
  const failures = [];

  for (const file of selectedFiles) {
    const record = {
      id: createFileId(),
      name: file.name,
      type: file.type,
      size: file.size,
      addedAt: Date.now(),
      notes: "",
      blob: file
    };

    try {
      await runFileRequest("readwrite", (store) => store.add(record));
      savedCount += 1;
    } catch (error) {
      failures.push(`${file.name}: ${error.message}`);
    }
  }

  fileInput.value = "";

  try {
    await refreshFileList();
  } catch (error) {
    setFileStatus(`Files were saved, but the list could not be refreshed: ${error.message}`);
    return;
  }

  const messages = [];
  if (savedCount) {
    messages.push(`${savedCount} file${savedCount === 1 ? "" : "s"} added.`);
  }
  if (failures.length) {
    messages.push(`Could not add ${failures.join("; ")}`);
  }
  setFileStatus(messages.join(" "));
}

if (fileInput && fileList && fileDialog) {
  fileInput.addEventListener("change", addSelectedFiles);

  fileList.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) {
      return;
    }

    const fileId = button.dataset.fileId;
    if (button.dataset.action === "open") {
      await openSavedFile(fileId);
      return;
    }

    if (button.dataset.action === "delete" && window.confirm("Remove this file and its saved notes?")) {
      try {
        await runFileRequest("readwrite", (store) => store.delete(fileId));
        if (activeFile && activeFile.id === fileId) {
          fileDialog.close();
        }
        await refreshFileList();
        setFileStatus("File removed.");
      } catch (error) {
        setFileStatus(`Could not remove file: ${error.message}`);
      }
    }
  });

  document.getElementById("save-file-note").addEventListener("click", saveActiveNote);
  document.getElementById("close-file-dialog").addEventListener("click", () => fileDialog.close());
  fileDialog.addEventListener("close", () => {
    activeFile = null;
    releaseActiveObjectUrl();
    filePreview.replaceChildren();
  });

  openFileDatabase()
    .then((database) => {
      fileDatabase = database;
      fileInput.disabled = false;
      return refreshFileList();
    })
    .catch((error) => {
      setFileStatus(`File storage is unavailable: ${error.message}`);
      fileInput.disabled = true;
    });
}

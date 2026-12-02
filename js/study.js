const SUBJECTS_KEY = "bsmart_study_subjects_v1";
const COURSES_KEY = "bsmart_study_courses_v1";
const ROUTINE_KEY = "bsmart_study_routine_v1";

document.addEventListener("DOMContentLoaded", () => {
  let subjects = readStorage(SUBJECTS_KEY, []);
  let courses = readStorage(COURSES_KEY, []);
  let routine = readStorage(ROUTINE_KEY, []);

  const coursesGrid = document.getElementById("coursesGrid");
  const courseTitleInput = document.getElementById("courseTitle");
  const courseInstructorInput = document.getElementById("courseInstructor");
  const courseFileInput = document.getElementById("courseFile");

  const renderCourses = () => {
    if (!courses.length) {
      coursesGrid.innerHTML = `<p class="study-empty">No courses added yet. Add your first course title above.</p>`;
      return;
    }

    coursesGrid.innerHTML = courses.map((course) => `
      <article class="study-course-card">
        <div class="study-card-top">
          <span class="study-card-icon" aria-hidden="true">▤</span>
          <button class="task-delete delete-course" data-id="${course.id}" type="button" title="Delete course" aria-label="Delete ${escapeHTML(course.title)}">×</button>
        </div>
        <h3>${escapeHTML(course.title)}</h3>
        <p>${course.instructor ? `Instructor: ${escapeHTML(course.instructor)}` : "No instructor added"}</p>
        ${course.fileName ? `
          <div class="course-file-info">
            <span>${escapeHTML(getFileIcon(course.fileName))} ${escapeHTML(course.fileName)}</span>
            <button class="course-file-open" type="button" data-id="${course.id}">Open</button>
          </div>
        ` : ""}
      </article>
    `).join("");

    coursesGrid.querySelectorAll(".delete-course").forEach((button) => {
      button.addEventListener("click", () => {
        courses = courses.filter((course) => course.id !== button.dataset.id);
        writeStorage(COURSES_KEY, courses);
        deleteCourseFile(button.dataset.id);
        renderCourses();
        showSharedToast("Course removed.");
      });
    });

    coursesGrid.querySelectorAll(".course-file-open").forEach((button) => {
      button.addEventListener("click", () => {
        openCourseFile(button.dataset.id).catch(() => {
          showSharedToast("Could not open the course file.");
        });
      });
    });
  };

  document.getElementById("addCourseBtn").addEventListener("click", async () => {
    const title = courseTitleInput.value.trim();
    const instructor = courseInstructorInput.value.trim();
    const file = courseFileInput.files[0];

    if (!title) {
      showSharedToast("Enter a course title.");
      courseTitleInput.focus();
      return;
    }

    if (file && !isAllowedCourseFile(file)) {
      showSharedToast("Choose a PDF, PPT/PPTX, or image file.");
      return;
    }

    if (file && file.size > 25 * 1024 * 1024) {
      showSharedToast("Choose a course file smaller than 25 MB.");
      return;
    }

    const courseId = makeStudyId();

    courses.unshift({
      id: courseId,
      title,
      instructor,
      fileName: file ? file.name : "",
      fileType: file ? file.type : "",
      fileSize: file ? file.size : 0
    });

    if (file) {
      try {
        await saveCourseFile(courseId, file);
      } catch (error) {
        courses.shift();
        showSharedToast("The selected file could not be stored.");
        return;
      }
    }

    writeStorage(COURSES_KEY, courses);
    courseTitleInput.value = "";
    courseInstructorInput.value = "";
    courseFileInput.value = "";
    renderCourses();
    showSharedToast("Course title added.");
  });

  const routineList = document.getElementById("routineList");
  const routineCourseInput = document.getElementById("routineCourseTitle");
  const routineDayInput = document.getElementById("routineDay");
  const routineStartInput = document.getElementById("routineStart");
  const routineEndInput = document.getElementById("routineEnd");
  const routineRoomInput = document.getElementById("routineRoom");

  const renderRoutine = () => {
    if (!routine.length) {
      routineList.innerHTML = `<p class="study-empty">No classes added yet. Create your first class routine above.</p>`;
      return;
    }

    const dayOrder = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    const sortedRoutine = [...routine].sort((a, b) => {
      const dayDifference = dayOrder.indexOf(a.day) - dayOrder.indexOf(b.day);
      return dayDifference || a.start.localeCompare(b.start);
    });

    routineList.innerHTML = sortedRoutine.map((item) => `
      <article class="routine-item">
        <div class="routine-day">${escapeHTML(item.day)}</div>
        <div class="routine-details">
          <strong>${escapeHTML(item.course)}</strong>
          <span>${formatTime(item.start)} – ${formatTime(item.end)}${item.room ? ` · ${escapeHTML(item.room)}` : ""}</span>
        </div>
        <button class="task-delete delete-routine" data-id="${item.id}" type="button" title="Delete class" aria-label="Delete ${escapeHTML(item.course)}">×</button>
      </article>
    `).join("");

    routineList.querySelectorAll(".delete-routine").forEach((button) => {
      button.addEventListener("click", () => {
        routine = routine.filter((item) => item.id !== button.dataset.id);
        writeStorage(ROUTINE_KEY, routine);
        renderRoutine();
        showSharedToast("Class removed from routine.");
      });
    });
  };

  document.getElementById("addRoutineBtn").addEventListener("click", () => {
    const course = routineCourseInput.value.trim();
    const day = routineDayInput.value;
    const start = routineStartInput.value;
    const end = routineEndInput.value;
    const room = routineRoomInput.value.trim();

    if (!course || !day || !start || !end) {
      showSharedToast("Enter the course title, day, start time, and end time.");
      return;
    }

    if (end <= start) {
      showSharedToast("End time must be later than start time.");
      return;
    }

    routine.unshift({
      id: makeStudyId(),
      course,
      day,
      start,
      end,
      room
    });

    writeStorage(ROUTINE_KEY, routine);
    routineCourseInput.value = "";
    routineDayInput.value = "";
    routineStartInput.value = "";
    routineEndInput.value = "";
    routineRoomInput.value = "";
    renderRoutine();
    showSharedToast("Class added to the routine.");
  });

  const renderSubjects = () => {
    const grid = document.getElementById("subjectsGrid");
    document.getElementById("subjectCount").textContent = subjects.length;

    if (!subjects.length) {
      grid.innerHTML = `<p style="color: var(--muted); font-size: 12px;">No subjects added yet. Add your first subject above!</p>`;
      return;
    }

    grid.innerHTML = subjects.map((sub) => {
      const percent = Math.round((sub.completed / sub.total) * 100);
      return `
        <article class="stat-card">
          <div class="stat-top">
            <span class="stat-icon stat-icon-blue">▤</span>
            <button class="task-delete" data-id="${sub.id}" title="Delete subject">×</button>
          </div>
          <h3 style="margin: 12px 0 4px; font-size: 15px;">${escapeHTML(sub.name)}</h3>
          <p class="stat-description">Completed: ${sub.completed} / ${sub.total} chapters (${percent}%)</p>
          <div class="mini-progress" style="margin-bottom: 14px;">
            <span style="width: ${percent}%;"></span>
          </div>
          <div style="display: flex; gap: 8px;">
            <button class="small-outline-button inc-chap" data-id="${sub.id}">+1 Chapter</button>
            <button class="small-outline-button dec-chap" data-id="${sub.id}">-1</button>
          </div>
        </article>
      `;
    }).join("");

    // Increase chapter
    grid.querySelectorAll(".inc-chap").forEach((btn) => {
      btn.addEventListener("click", () => {
        subjects = subjects.map((s) =>
          s.id === btn.dataset.id ? { ...s, completed: Math.min(s.total, s.completed + 1) } : s
        );
        writeStorage(SUBJECTS_KEY, subjects);
        renderSubjects();
      });
    });

    // Decrease chapter
    grid.querySelectorAll(".dec-chap").forEach((btn) => {
      btn.addEventListener("click", () => {
        subjects = subjects.map((s) =>
          s.id === btn.dataset.id ? { ...s, completed: Math.max(0, s.completed - 1) } : s
        );
        writeStorage(SUBJECTS_KEY, subjects);
        renderSubjects();
      });
    });

    // Delete subject
    grid.querySelectorAll(".task-delete").forEach((btn) => {
      btn.addEventListener("click", () => {
        subjects = subjects.filter((s) => s.id !== btn.dataset.id);
        writeStorage(SUBJECTS_KEY, subjects);
        renderSubjects();
        showSharedToast("Subject removed.");
      });
    });
  };

  document.getElementById("addSubjectBtn").addEventListener("click", () => {
    const name = document.getElementById("subjectName").value.trim();
    const total = parseInt(document.getElementById("totalChapters").value, 10);

    if (!name || !total || total < 1) {
      return showSharedToast("Enter a valid subject name and chapter count.");
    }

    subjects.unshift({
      id: Date.now().toString(),
      name,
      total,
      completed: 0
    });

    writeStorage(SUBJECTS_KEY, subjects);
    document.getElementById("subjectName").value = "";
    document.getElementById("totalChapters").value = "";
    renderSubjects();
    showSharedToast("Subject added to Study Management!");
  });

  renderCourses();
  renderRoutine();
  renderSubjects();
});

function makeStudyId() {
  return window.crypto && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function formatTime(time) {
  const [hour, minute] = time.split(":").map(Number);
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
}

function isAllowedCourseFile(file) {
  const allowedTypes = [
    "application/pdf",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation"
  ];
  const allowedExtensions = /\.(pdf|ppt|pptx|png|jpe?g|gif|webp|bmp)$/i;
  return file.type.startsWith("image/") ||
    allowedTypes.includes(file.type) ||
    allowedExtensions.test(file.name);
}

function getFileIcon(fileName) {
  const extension = fileName.split(".").pop()?.toLowerCase();
  if (extension === "pdf") return "PDF";
  if (extension === "ppt" || extension === "pptx") return "PPT";
  return "IMG";
}

function openCourseDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("bsmart-course-files", 1);

    request.onupgradeneeded = () => {
      request.result.createObjectStore("files");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveCourseFile(courseId, file) {
  const database = await openCourseDatabase();
  await new Promise((resolve, reject) => {
    const transaction = database.transaction("files", "readwrite");
    transaction.objectStore("files").put(file, courseId);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
  database.close();
}

async function openCourseFile(courseId) {
  const database = await openCourseDatabase();
  const file = await new Promise((resolve, reject) => {
    const transaction = database.transaction("files", "readonly");
    const request = transaction.objectStore("files").get(courseId);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  database.close();

  if (!file) {
    showSharedToast("The imported file is no longer available.");
    return;
  }

  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

async function deleteCourseFile(courseId) {
  const database = await openCourseDatabase();
  await new Promise((resolve, reject) => {
    const transaction = database.transaction("files", "readwrite");
    transaction.objectStore("files").delete(courseId);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
  database.close();
}

function escapeHTML(str) {
  return str.replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));
}
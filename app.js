const STORAGE_KEY = "academicRecordData";

const DEFAULT_GRADE_SCALE = {
  "A+": 4.0, "A": 4.0, "A-": 3.7,
  "B+": 3.3, "B": 3.0, "B-": 2.7,
  "C+": 2.3, "C": 2.0, "C-": 1.7,
  "D+": 1.3, "D": 1.0, "F": 0.0
};

let state = null;
let chartInstance = null;
let editingCourse = {};

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function makeId() {
  return "c" + Math.random().toString(36).slice(2, 10);
}

function weightedGpa(courses) {
  let totalPoints = 0;
  let totalCredits = 0;
  courses.forEach((c) => {
    const point = state.gradeScale[c.grade];
    const credits = Number(c.credits) || 0;
    if (typeof point !== "number" || credits <= 0) return;
    totalPoints += point * credits;
    totalCredits += credits;
  });
  if (totalCredits === 0) return null;
  return totalPoints / totalCredits;
}

function semesterGpa(sem) {
  return weightedGpa(sem.courses);
}

function cumulativeGpa() {
  return weightedGpa(state.semesters.flatMap((s) => s.courses));
}

function fmtGpa(v) {
  return v === null || v === undefined ? "—" : v.toFixed(2);
}

function gradeColor(grade) {
  const p = state.gradeScale[grade];
  if (typeof p !== "number") return { bg: "var(--border)", fg: "var(--text-secondary)" };
  if (p >= 3.5) return { bg: "var(--success-bg)", fg: "var(--success-fg)" };
  if (p >= 2.5) return { bg: "var(--warning-bg)", fg: "var(--warning-fg)" };
  return { bg: "var(--danger-bg)", fg: "var(--danger-fg)" };
}

function showSetupScreen() {
  document.getElementById("setup-screen").style.display = "block";
  document.getElementById("dashboard").style.display = "none";
}

function showDashboard() {
  document.getElementById("setup-screen").style.display = "none";
  document.getElementById("dashboard").style.display = "block";
  render();
}

document.getElementById("setup-submit").addEventListener("click", () => {
  const name = document.getElementById("setup-name").value.trim();
  const studentId = document.getElementById("setup-id").value.trim();
  const university = document.getElementById("setup-university").value.trim();
  const program = document.getElementById("setup-program").value.trim();
  const batch = document.getElementById("setup-batch").value.trim();
  const semCount = Math.max(1, Math.min(14, Number(document.getElementById("setup-sem-count").value) || 1));

  if (!name || !university) {
    alert("Please enter at least your name and university.");
    return;
  }

  state = {
    profile: { name, studentId, university, program, batch },
    gradeScale: { ...DEFAULT_GRADE_SCALE },
    semesters: Array.from({ length: semCount }, (_, i) => ({ number: i + 1, courses: [] }))
  };
  saveState();
  showDashboard();
});

document.getElementById("setup-import-btn").addEventListener("click", () => {
  document.getElementById("file-input").click();
});

function render() {
  renderHeader();
  renderChart();
  renderSemesters();
  renderSettingsForm();
}

function renderHeader() {
  const { profile } = state;
  document.getElementById("header-university").textContent = profile.university;
  document.getElementById("header-program").textContent =
    "Academic record" + (profile.program ? " · " + profile.program : "");
  document.getElementById("header-name").textContent = profile.name;
  document.getElementById("fact-id").textContent = profile.studentId || "—";
  document.getElementById("fact-batch").textContent = profile.batch || "—";

  const totalCourses = state.semesters.reduce((sum, s) => sum + s.courses.length, 0);
  document.getElementById("fact-total").textContent = totalCourses;

  document.getElementById("header-gpa-value").textContent = fmtGpa(cumulativeGpa());

  const semsWithGpa = state.semesters
    .map((s) => ({ n: s.number, gpa: semesterGpa(s) }))
    .filter((s) => s.gpa !== null);
  const best = semsWithGpa.length ? semsWithGpa.reduce((a, b) => (b.gpa > a.gpa ? b : a)) : null;
  document.getElementById("fact-best").textContent = best ? "Sem " + best.n + " (" + fmtGpa(best.gpa) + ")" : "—";

  return best;
}

function renderChart() {
  const labels = state.semesters.map((s) => "Sem " + s.number);
  const data = state.semesters.map((s) => semesterGpa(s));

  if (chartInstance) chartInstance.destroy();
  chartInstance = new Chart(document.getElementById("gpaChart"), {
    type: "line",
    data: {
      labels,
      datasets: [{
        data,
        borderColor: "#2563eb",
        backgroundColor: "rgba(37,99,235,0.08)",
        fill: true,
        tension: 0.3,
        pointRadius: 4,
        pointBackgroundColor: "#2563eb",
        spanGaps: true
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { min: 0, max: 4.0, grid: { color: "#f1f5f9" } },
        x: { grid: { display: false } }
      }
    }
  });
}

function renderSemesters() {
  const best = (() => {
    const semsWithGpa = state.semesters
      .map((s) => ({ n: s.number, gpa: semesterGpa(s) }))
      .filter((s) => s.gpa !== null);
    return semsWithGpa.length ? semsWithGpa.reduce((a, b) => (b.gpa > a.gpa ? b : a)) : null;
  })();

  const container = document.getElementById("semester-list");
  container.innerHTML = "";

  state.semesters.forEach((sem) => {
    const gpa = semesterGpa(sem);
    const isBest = best && sem.number === best.n;

    const item = document.createElement("div");
    item.className = "semester-item";
    item.dataset.semNumber = sem.number;

    const header = document.createElement("button");
    header.className = "semester-header";
    header.type = "button";
    header.innerHTML = `
      <span class="semester-left">
        <span class="chevron">&#9656;</span>
        <span class="semester-name">Semester ${sem.number}</span>
        ${isBest ? '<span class="badge-best">Best</span>' : ""}
      </span>
      <span class="semester-right">
        <span class="semester-count">${sem.courses.length} course${sem.courses.length === 1 ? "" : "s"}</span>
        <span class="semester-gpa">GPA ${fmtGpa(gpa)}</span>
      </span>`;

    const body = document.createElement("div");
    body.className = "semester-body";

    if (sem.courses.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-note";
      empty.textContent = "No courses added yet for this semester.";
      body.appendChild(empty);
    } else {
      const grid = document.createElement("div");
      grid.className = "course-grid";
      sem.courses.forEach((c) => {
        const colors = gradeColor(c.grade);
        const card = document.createElement("div");
        card.className = "course-card";
        card.dataset.courseName = c.name.toLowerCase();
        card.innerHTML = `
          <div>
            <p class="course-name">${escapeHtml(c.name)}</p>
            <p class="course-points">${c.marks} / 100 · ${c.credits} credit${Number(c.credits) === 1 ? "" : "s"}</p>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="grade-pill" style="background:${colors.bg}; color:${colors.fg};">${escapeHtml(c.grade)}</span>
            <button class="icon-btn" data-action="edit" data-sem="${sem.number}" data-id="${c.id}" title="Edit" aria-label="Edit course">&#9998;</button>
            <button class="icon-btn" data-action="delete" data-sem="${sem.number}" data-id="${c.id}" title="Delete" aria-label="Delete course">&times;</button>
          </div>`;
        grid.appendChild(card);
      });
      body.appendChild(grid);
    }

    const editingId = editingCourse[sem.number] || null;
    const editingRecord = editingId ? sem.courses.find((c) => c.id === editingId) : null;

    const form = document.createElement("div");
    form.className = "course-form";
    form.innerHTML = `
      <input type="text" class="cf-name" placeholder="Course name" value="${editingRecord ? escapeHtml(editingRecord.name) : ""}" />
      <select class="cf-grade">
        ${Object.keys(state.gradeScale).map((g) => `<option value="${g}" ${editingRecord && editingRecord.grade === g ? "selected" : ""}>${g}</option>`).join("")}
      </select>
      <input type="number" class="cf-marks" placeholder="Marks" min="0" max="100" value="${editingRecord ? editingRecord.marks : ""}" />
      <input type="number" class="cf-credits" placeholder="Credits" min="0" max="20" value="${editingRecord ? editingRecord.credits : ""}" />
      <button class="btn btn-primary cf-submit" type="button">${editingRecord ? "Save changes" : "Add course"}</button>
      ${editingRecord ? '<button class="btn cf-cancel" type="button">Cancel</button>' : ""}
    `;
    body.appendChild(form);

    form.querySelector(".cf-submit").addEventListener("click", () => {
      const name = form.querySelector(".cf-name").value.trim();
      const grade = form.querySelector(".cf-grade").value;
      const marks = Number(form.querySelector(".cf-marks").value);
      const credits = Number(form.querySelector(".cf-credits").value);

      if (!name || !grade || Number.isNaN(marks) || Number.isNaN(credits) || credits <= 0) {
        alert("Please fill in course name, grade, marks, and credits (credits must be greater than 0).");
        return;
      }

      if (editingRecord) {
        editingRecord.name = name;
        editingRecord.grade = grade;
        editingRecord.marks = marks;
        editingRecord.credits = credits;
        editingCourse[sem.number] = null;
      } else {
        sem.courses.push({ id: makeId(), name, grade, marks, credits });
      }
      saveState();
      render();
      openSemester(sem.number);
    });

    const cancelBtn = form.querySelector(".cf-cancel");
    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => {
        editingCourse[sem.number] = null;
        render();
        openSemester(sem.number);
      });
    }

    const setOpen = (open) => {
      body.classList.toggle("open", open);
      header.querySelector(".chevron").classList.toggle("open", open);
    };
    header.addEventListener("click", () => setOpen(!body.classList.contains("open")));

    item.appendChild(header);
    item.appendChild(body);
    container.appendChild(item);

    if (editingId) setOpen(true);
  });

  container.querySelectorAll(".icon-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const semNumber = Number(btn.dataset.sem);
      const courseId = btn.dataset.id;
      if (btn.dataset.action === "delete") {
        if (!confirm("Delete this course?")) return;
        const sem = state.semesters.find((s) => s.number === semNumber);
        sem.courses = sem.courses.filter((c) => c.id !== courseId);
        saveState();
        render();
        openSemester(semNumber);
      } else if (btn.dataset.action === "edit") {
        editingCourse[semNumber] = courseId;
        render();
        openSemester(semNumber);
      }
    });
  });

  applySearchFilter();
}

function openSemester(number) {
  const item = document.querySelector(`.semester-item[data-sem-number="${number}"]`);
  if (!item) return;
  item.querySelector(".semester-body").classList.add("open");
  item.querySelector(".chevron").classList.add("open");
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function renderSettingsForm() {
  document.getElementById("settings-name").value = state.profile.name || "";
  document.getElementById("settings-id").value = state.profile.studentId || "";
  document.getElementById("settings-university").value = state.profile.university || "";
  document.getElementById("settings-program").value = state.profile.program || "";
  document.getElementById("settings-batch").value = state.profile.batch || "";

  const editor = document.getElementById("grade-scale-editor");
  editor.innerHTML = "";
  Object.entries(state.gradeScale).forEach(([grade, points]) => {
    const row = document.createElement("div");
    row.className = "grade-row";
    row.innerHTML = `
      <input type="text" class="gr-letter" value="${escapeHtml(grade)}" placeholder="Grade" />
      <input type="number" class="gr-points" value="${points}" step="0.1" min="0" max="4" placeholder="Points" />
      <button class="icon-btn gr-remove" type="button" title="Remove" aria-label="Remove grade">&times;</button>
    `;
    row.querySelector(".gr-remove").addEventListener("click", () => row.remove());
    editor.appendChild(row);
  });
}

document.getElementById("settings-toggle").addEventListener("click", () => {
  const panel = document.getElementById("settings-panel");
  panel.style.display = panel.style.display === "block" ? "none" : "block";
});

document.getElementById("settings-save-profile").addEventListener("click", () => {
  state.profile = {
    name: document.getElementById("settings-name").value.trim(),
    studentId: document.getElementById("settings-id").value.trim(),
    university: document.getElementById("settings-university").value.trim(),
    program: document.getElementById("settings-program").value.trim(),
    batch: document.getElementById("settings-batch").value.trim()
  };
  saveState();
  render();
  alert("Profile saved.");
});

document.getElementById("add-grade-row").addEventListener("click", () => {
  const editor = document.getElementById("grade-scale-editor");
  const row = document.createElement("div");
  row.className = "grade-row";
  row.innerHTML = `
    <input type="text" class="gr-letter" value="" placeholder="Grade" />
    <input type="number" class="gr-points" value="" step="0.1" min="0" max="4" placeholder="Points" />
    <button class="icon-btn gr-remove" type="button" title="Remove" aria-label="Remove grade">&times;</button>
  `;
  row.querySelector(".gr-remove").addEventListener("click", () => row.remove());
  editor.appendChild(row);
});

document.getElementById("settings-save-scale").addEventListener("click", () => {
  const rows = document.querySelectorAll("#grade-scale-editor .grade-row");
  const newScale = {};
  let valid = true;
  rows.forEach((row) => {
    const letter = row.querySelector(".gr-letter").value.trim();
    const points = Number(row.querySelector(".gr-points").value);
    if (!letter || Number.isNaN(points)) { valid = false; return; }
    newScale[letter] = points;
  });
  if (!valid || Object.keys(newScale).length === 0) {
    alert("Every grade needs a letter and a points value.");
    return;
  }
  state.gradeScale = newScale;
  saveState();
  render();
  alert("Grading scale saved.");
});

document.getElementById("add-semester-btn").addEventListener("click", () => {
  const nextNumber = state.semesters.length
    ? Math.max(...state.semesters.map((s) => s.number)) + 1
    : 1;
  state.semesters.push({ number: nextNumber, courses: [] });
  saveState();
  render();
});

document.getElementById("export-btn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = (state.profile.name || "academic-record").replace(/\s+/g, "-").toLowerCase() + "-backup.json";
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById("import-btn").addEventListener("click", () => {
  document.getElementById("file-input").click();
});

document.getElementById("file-input").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!parsed.profile || !parsed.gradeScale || !parsed.semesters) {
        throw new Error("Missing fields");
      }
      state = parsed;
      saveState();
      showDashboard();
    } catch (err) {
      alert("That file doesn't look like a valid backup.");
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

document.getElementById("reset-btn").addEventListener("click", () => {
  if (!confirm("This deletes everything saved in this browser. Export a backup first if you want to keep it. Continue?")) return;
  localStorage.removeItem(STORAGE_KEY);
  state = null;
  document.getElementById("settings-panel").style.display = "none";
  showSetupScreen();
});

function applySearchFilter() {
  const searchInput = document.getElementById("course-search");
  const q = searchInput.value.toLowerCase().trim();
  const searchClear = document.getElementById("search-clear");
  searchClear.classList.toggle("visible", q !== "");

  document.querySelectorAll(".semester-item").forEach((item) => {
    const semNumber = item.dataset.semNumber;
    const body = item.querySelector(".semester-body");
    const chevron = item.querySelector(".chevron");
    const cards = item.querySelectorAll(".course-card");

    cards.forEach((c) => c.classList.remove("highlight"));

    if (q === "") {
      item.style.display = "";
      return;
    }

    const semMatch = ("semester " + semNumber).includes(q);
    let anyCourseMatch = false;
    cards.forEach((c) => {
      if (c.dataset.courseName.includes(q)) {
        c.classList.add("highlight");
        anyCourseMatch = true;
      }
    });

    const hasMatch = semMatch || anyCourseMatch;
    item.style.display = hasMatch ? "" : "none";

    if (anyCourseMatch) {
      body.classList.add("open");
      chevron.classList.add("open");
    }
  });
}

document.getElementById("course-search").addEventListener("input", applySearchFilter);
document.getElementById("search-clear").addEventListener("click", () => {
  const input = document.getElementById("course-search");
  input.value = "";
  applySearchFilter();
  input.focus();
});

document.addEventListener("DOMContentLoaded", () => {
  state = loadState();
  if (state) {
    showDashboard();
  } else {
    showSetupScreen();
  }
});

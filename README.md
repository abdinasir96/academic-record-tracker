# Academic Record Tracker

A lightweight, privacy-first GPA and academic record tracker that runs entirely in your browser. No backend, no accounts, no data ever leaves your device.

![No backend](https://img.shields.io/badge/backend-none-blue)
![Storage](https://img.shields.io/badge/storage-localStorage-green)
![License](https://img.shields.io/badge/license-MIT-lightgrey)

## Overview

This app lets students set up a personal academic profile once, then track courses, grades, and credits semester by semester, with GPA automatically calculated using a customizable grading scale.

Everything is stored locally in the browser via `localStorage`. There's no server, no sign-up, and no tracking. You can export a JSON backup at any time and import it later (or on another device).

## Features

- **One-time setup** - enter your name, student ID, university, program, batch, and number of semesters
- **Automatic GPA calculation** - cumulative CGPA and per-semester GPA, weighted by credit hours
- **Custom grading scale** - add, edit, or remove grade letters and their point values to match your university's system
- **Semester management** - add semesters, add/edit/delete courses within each one
- **Visual GPA trend** - a line chart (via Chart.js) showing GPA progress across semesters
- **Search** - quickly find a course or jump to a specific semester
- **Backup & restore** - export your full record as a `.json` file, and import it back anytime
- **Reset** - wipe all local data with a confirmation prompt
- **Responsive design** - works cleanly on both desktop and mobile

## Screenshots

![Dashboard](screenshots/dashboard.png)
![Dashboard](screenshots/semesters.png)
![Setup screen](screenshots/setup.png)

## Tech Stack

- **Vanilla JavaScript** (no frameworks, no build step)
- **Chart.js** (loaded via CDN) for the GPA trend chart
- **HTML5 / CSS3** with CSS custom properties for theming
- **`localStorage`** for persistence - nothing is sent over the network

## Getting Started

No installation or build process required.

1. Clone the repository:
   ```bash
   git clone https://github.com/abdinasir96/academic-record-tracker.git
   cd academic-record-tracker
   ```
2. Open `index.html` directly in your browser, **or** serve it locally:
   ```bash
   npx serve .
   ```
   (any static file server works)

That's it - the app runs fully client-side.

## Usage

1. On first load, fill in the setup form (name, university, program, batch, number of semesters).
2. Add courses to each semester with name, marks, credits, and grade.
3. GPA updates automatically as you add or edit courses.
4. Use **Settings** to update your profile or customize the grading scale.
5. Use **Export backup** regularly to save a copy of your data - since it only lives in your browser, clearing browser data will erase it unless you've backed it up.

## Project Structure

```
.
├── index.html   # App structure & layout
├── style.css    # Styling and theming (CSS variables)
└── app.js       # App logic: state, rendering, GPA calculation, import/export
```

## Data Format

Exported backups are plain JSON with this shape:

```json
{
  "profile": {
    "name": "",
    "studentId": "",
    "university": "",
    "program": "",
    "batch": ""
  },
  "gradeScale": { "A+": 4.0, "A": 4.0, "...": "..." },
  "semesters": [
    {
      "number": 1,
      "courses": [
        { "id": "c123abc", "name": "", "marks": 0, "credits": 0, "grade": "" }
      ]
    }
  ]
}
```

## Roadmap Ideas

- [ ] Dark mode
- [ ] Per-course notes/attachments
- [ ] PDF export of transcript
- [ ] Multiple profile support

## License

This project is licensed under the [MIT License](LICENSE).

## Author

Calculated and designed by **Abdinasir Mohamed Ali**

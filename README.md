# Student Manager – Reference-Matched Dashboard

## Features
- Student add, edit and delete
- Required-field, email-format and duplicate-email validation
- Success and error feedback banners
- Search by student name or email
- Filter by course and grade
- Sort by newest, name A–Z/Z–A, and grade
- Pagination (5, 10 or 20 records)
- Course selection and grade management
- CSV and Excel-compatible XLS export
- Dark mode
- Hide/show student table
- Dashboard summary cards for total students and courses
- Responsive layout with a graduate illustration in the student form
- Browser localStorage persistence

## Run
1. Extract the ZIP.
2. Open this folder in VS Code.
3. Install the Live Server extension if needed.
4. Right-click `index.html` and choose **Open with Live Server**.

## Notes
- This is a front-end mini-project; it does not use a database or backend.
- Records are stored in the same browser using localStorage.
- Excel export creates an Excel-compatible `.xls` file. CSV is also supported.
- jQuery and Google Fonts use CDNs, so an internet connection is needed.
- The hide/show list and feedback effects use jQuery slideToggle/fade effects.

- Statistics and Settings sidebar entries and the Key Features footer panel have been removed as requested.
- Attendance tracking is not included.


Final fixes: removed the Key Features panel, aligned Course and Grade dropdown arrows, and retained the existing JavaScript element IDs and functionality. Open the extracted project folder in VS Code and run index.html with Live Server. Do not open index.html from inside the ZIP archive.

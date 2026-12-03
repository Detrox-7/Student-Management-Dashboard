$(function () {
  "use strict";
  const STORAGE_KEY = "student_manager_records_v3";
  const THEME_KEY = "student_manager_theme";
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  let students = loadStudents();
  let currentPage = 1;
  let pendingDeleteId = null;

  function loadStudents() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(data) ? data : [];
    } catch (e) { return []; }
  }
  function saveStudents() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(students)); return true; }
    catch (e) { showMessage("Your browser could not save the record. Check storage settings.", "error"); return false; }
  }
  function showMessage(message, type) {
    const isSuccess = type === "success";
    const $box = $(isSuccess ? "#successMessage" : "#errorMessage");
    const other = isSuccess ? "#errorMessage" : "#successMessage";
    $(other).stop(true, true).hide();
    $box.stop(true, true).hide();
    $(isSuccess ? "#successText" : "#errorText").text(message);
    $box.fadeIn(180);
    if (showMessage.timer) clearTimeout(showMessage.timer);
    showMessage.timer = setTimeout(() => $box.fadeOut(250), 5000);
  }
  function initials(name) {
    return String(name || "?").trim().split(/\s+/).slice(0,2).map(x => x[0].toUpperCase()).join("");
  }
  function gradeValue(grade) {
    return ({"A+":7,"A":6,"B+":5,"B":4,"C":3,"D":2,"F":1})[grade] || 0;
  }
  function dateText(date) { return date ? new Date(date).toLocaleDateString() : "—"; }
  function updateStats() {
    $("#totalStudents").text(students.length);
    $("#totalCourses").text(new Set(students.map(s => s.course).filter(Boolean)).size);
    const grades = students.map(s => s.grade).filter(Boolean).sort((a,b) => gradeValue(b)-gradeValue(a));
    $("#topGrade").text(grades[0] || "—");
    const now = new Date();
    $("#addedThisMonth").text(students.filter(s => {
      const d = new Date(s.createdAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length);
    $("#recordCount").text(students.length);
  }
  function refreshCourseFilter() {
    const selected = $("#courseFilter").val() || "";
    const courses = [...new Set(students.map(s => s.course).filter(Boolean))].sort();
    $("#courseFilter").empty().append($("<option>").val("").text("All courses"));
    courses.forEach(c => $("#courseFilter").append($("<option>").val(c).text(c)));
    $("#courseFilter").val(selected);
  }
  function filteredStudents() {
    const q = $("#searchInput").val().trim().toLowerCase();
    const course = $("#courseFilter").val();
    const grade = $("#gradeFilter").val();
    let list = students.filter(s =>
      (!q || s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)) &&
      (!course || s.course === course) &&
      (!grade || (grade === "Unassigned" ? !s.grade : s.grade === grade))
    );
    const sort = $("#sortBy").val();
    if (sort === "nameAsc") list.sort((a,b) => a.name.localeCompare(b.name));
    if (sort === "nameDesc") list.sort((a,b) => b.name.localeCompare(a.name));
    if (sort === "grade") list.sort((a,b) => gradeValue(b.grade)-gradeValue(a.grade));
    if (sort === "newest") list.sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt));
    return list;
  }
  function renderStudents() {
    refreshCourseFilter();
    updateStats();
    const list = filteredStudents();
    const size = Number($("#pageSize").val()) || 10;
    const pages = Math.max(1, Math.ceil(list.length/size));
    currentPage = Math.min(currentPage, pages);
    const start = (currentPage-1)*size;
    const rows = list.slice(start,start+size);
    const $body = $("#studentTableBody").empty();
    rows.forEach((s, index) => {
      const $tr = $("<tr>");
      $("<td>").text(start+index+1).appendTo($tr);
      const $name = $("<div>").addClass("student-name");
      $("<span>").addClass("student-initial").text(initials(s.name)).appendTo($name);
      $("<span>").text(s.name).appendTo($name);
      $("<td>").append($name).appendTo($tr);
      $("<td>").addClass("email-cell").text(s.email).appendTo($tr);
      $("<td>").text(s.course || "—").appendTo($tr);
      $("<td>").append($("<span>").addClass("grade-badge").text(s.grade || "Not assigned")).appendTo($tr);
      $("<td>").text(dateText(s.createdAt)).appendTo($tr);
      const $actions = $("<div>").addClass("row-actions");
      $("<button>").attr({"type":"button","data-id":s.id}).addClass("edit-btn edit-student").text("✎").appendTo($actions);
      $("<button>").attr({"type":"button","data-id":s.id}).addClass("delete-btn delete-student").text("▣").appendTo($actions);
      $("<td>").append($actions).appendTo($tr);
      $body.append($tr);
    });
    $("#emptyState").toggle(list.length === 0);
    $("#pageInfo").text(list.length ? `Showing ${start+1} to ${Math.min(start+size,list.length)} of ${list.length} students` : "Showing 0 students");
    $("#pageNumber").text(`${currentPage} / ${pages}`);
    $("#prevPage").prop("disabled", currentPage <= 1);
    $("#nextPage").prop("disabled", currentPage >= pages);
  }
  function resetForm() {
    $("#studentForm")[0].reset();
    $("#editId").val("");
    $("#submitBtn").html("➤ &nbsp; Add Student");
    $("#cancelEdit").addClass("hidden");
  }
  function exportRecords() {
    return filteredStudents().map(s => ({
      "Name":s.name,"Email":s.email,"Course":s.course || "",
      "Grade":s.grade || "Not assigned","Date Added":dateText(s.createdAt)
    }));
  }
  function quoteCsv(value) { return '"' + String(value ?? "").replace(/"/g,'""') + '"'; }
  function download(content, name, type) {
    const blob = new Blob(["\ufeff",content],{type});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }
  function exportCsv() {
    const rows = exportRecords();
    if (!rows.length) return showMessage("There are no student records to export.", "error");
    const keys = Object.keys(rows[0]);
    const csv = [keys.map(quoteCsv).join(","),...rows.map(r => keys.map(k => quoteCsv(r[k])).join(","))].join("\r\n");
    download(csv,"Student_Records.csv","text/csv;charset=utf-8");
    showMessage("Student records exported to CSV successfully.","success");
  }
  function escapeHtml(v) {
    return String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function exportExcel() {
    const rows = exportRecords();
    if (!rows.length) return showMessage("There are no student records to export.", "error");
    const keys = Object.keys(rows[0]);
    const table = `<table><tr>${keys.map(k=>`<th>${escapeHtml(k)}</th>`).join("")}</tr>${rows.map(r=>`<tr>${keys.map(k=>`<td>${escapeHtml(r[k])}</td>`).join("")}</tr>`).join("")}</table>`;
    download(`<!doctype html><html><head><meta charset="utf-8"></head><body>${table}</body></html>`,"Student_Records.xls","application/vnd.ms-excel");
    showMessage("Excel-compatible student file exported successfully.","success");
  }

  $("#todayLabel").text(new Date().toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"}));
  if (localStorage.getItem(THEME_KEY)==="dark") $("body").addClass("dark");
  $("#themeToggle").on("click",function(){
    $("body").toggleClass("dark");
    const dark=$("body").hasClass("dark");
    localStorage.setItem(THEME_KEY,dark?"dark":"light");
  });

  $("#studentForm").on("submit",function(e){
    e.preventDefault();
    const id=$("#editId").val(), name=$("#studentName").val().trim();
    const email=$("#studentEmail").val().trim().toLowerCase();
    const course=$("#course").val(), grade=$("#grade").val();
    if(!name || !email) return showMessage("Please enter the student name and email address.","error");
    if(!emailPattern.test(email)) return showMessage("Please enter a valid email address.","error");
    if(students.some(s=>s.email.toLowerCase()===email && s.id!==id)) return showMessage("This email address is already registered.","error");
    if(id){
      const i=students.findIndex(s=>s.id===id);
      if(i<0) return showMessage("Student record could not be found.","error");
      const old=students[i]; students[i]={...old,name,email,course,grade};
      if(!saveStudents()){students[i]=old;return;}
      showMessage("Student details updated successfully!","success");
    }else{
      const item={id:"STU-"+Date.now().toString(36).toUpperCase(),name,email,course,grade,createdAt:new Date().toISOString()};
      students.unshift(item);
      if(!saveStudents()){students.shift();return;}
      showMessage("Student added successfully!","success");
    }
    resetForm(); currentPage=1; renderStudents();
  });
  $("#cancelEdit").on("click",resetForm);

  $("#studentTableBody").on("click",".edit-student",function(){
    const s=students.find(x=>x.id===$(this).data("id")); if(!s)return;
    $("#editId").val(s.id); $("#studentName").val(s.name); $("#studentEmail").val(s.email);
    $("#course").val(s.course||""); $("#grade").val(s.grade||"");
    $("#submitBtn").text("Save Changes"); $("#cancelEdit").removeClass("hidden");
    $("html,body").animate({scrollTop:0},250); $("#studentName").trigger("focus");
  });
  $("#studentTableBody").on("click",".delete-student",function(){
    pendingDeleteId=$(this).data("id");
    const s=students.find(x=>x.id===pendingDeleteId);
    $("#deleteText").text(s?`Delete ${s.name}'s student record? This cannot be undone.`:"This record will be deleted.");
    $("#deleteModal").removeClass("hidden");
  });
  $("#cancelDelete").on("click",()=>{$("#deleteModal").addClass("hidden");pendingDeleteId=null;});
  $("#confirmDelete").on("click",function(){
    if(!pendingDeleteId)return;
    const before=students; students=students.filter(s=>s.id!==pendingDeleteId);
    if(!saveStudents()){students=before;return;}
    if($("#editId").val()===pendingDeleteId)resetForm();
    pendingDeleteId=null;$("#deleteModal").addClass("hidden");renderStudents();
    showMessage("Student deleted successfully.","success");
  });

  $("#searchInput,#courseFilter,#gradeFilter,#sortBy,#pageSize").on("input change",function(){currentPage=1;renderStudents();});
  $("#prevPage").on("click",function(){if(currentPage>1){currentPage--;renderStudents();}});
  $("#nextPage").on("click",function(){currentPage++;renderStudents();});
  $("#exportCsv").on("click",exportCsv);
  $("#exportExcel").on("click",exportExcel);
  $("#filterToggle").on("click",function(){$("#filterBar").stop(true,true).slideToggle(180);});
  $("#hideList").on("click",function(){
    $("#tableContent").stop(true,true).slideToggle(220);
    const hidden=$("#tableContent").is(":visible");
    $(this).html(hidden?"⌃ &nbsp; Hide List":"⌄ &nbsp; Show List");
  });
  $(".close-message").on("click",function(){$("#"+$(this).data("close")).fadeOut(180);});
  $(".nav-link").on("click",function(){
    $(".nav-link").removeClass("active");$(this).addClass("active");
  });
  renderStudents();
});

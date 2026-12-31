const PASS = 40, KEY = "marks-tracker";
const $ = id => document.getElementById(id);
let students = load();
let editId = null, removed = null;

// ===== Storage =====
function load() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(data)) return data;
  } catch (e) {}
  return [
    { id: 1, name: "Asha", marks: 88 },
    { id: 2, name: "Ravi", marks: 54 },
    { id: 3, name: "Neha", marks: 93 },
    { id: 4, name: "Karan", marks: 35 }
  ];
}
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(students)); } catch (e) {}
}

// ===== CRUD =====
function createStudent(name, marks) {
  const id = Math.max(0, ...students.map(s => s.id)) + 1;
  students.push({ id, name, marks });
}
function readStudents(keyword, order) {
  const key = keyword.trim().toLowerCase();
  const found = students.filter(s => s.name.toLowerCase().includes(key));
  if (order === "name") found.sort((a, b) => a.name.localeCompare(b.name));
  if (order === "marks") found.sort((a, b) => b.marks - a.marks);
  return found;
}
function updateStudent(id, name, marks) {
  students = students.map(s => s.id === id ? { id, name, marks } : s);
}
function deleteStudent(id) {
  students = students.filter(s => s.id !== id);
}

// ===== Screen =====
function make(tag, className, text) {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  return el;
}

function render() {
  const visible = readStudents($("search").value, $("sort").value);
  $("list").replaceChildren(...visible.map(s => {
    const li = make("li", s.marks >= PASS ? "" : "fail", "");
    const bar = make("div", "bar", "");
    const fill = make("i", "", "");
    fill.style.width = s.marks + "%";
    bar.append(fill);
    const acts = make("div", "acts", "");
    const edit = make("button", "", "Edit");
    edit.onclick = () => startEdit(s);
    const del = make("button", "", "Delete");
    del.onclick = () => remove(s);
    acts.append(edit, del);
    li.append(make("span", "name", s.name), make("span", "", s.marks >= PASS ? "Pass" : "Fail"),
      make("span", "score", s.marks), bar, acts);
    return li;
  }));
  if (!visible.length) {
    $("list").append(make("li", "", students.length ? "No name matches your search." : "No students yet. Use Add student."));
  }

  renderDashboard();
}

function renderDashboard() {
  const n = students.length;
  const best = Math.max(...students.map(s => s.marks));
  $("total").textContent = n;
  $("avg").textContent = n ? (students.reduce((a, s) => a + s.marks, 0) / n).toFixed(1) : "–";
  $("top").textContent = n ? students.filter(s => s.marks === best).map(s => s.name).join(", ") : "–";
  $("rate").textContent = n ? Math.round(students.filter(s => s.marks >= PASS).length / n * 100) + "%" : "–";
  const passed = students.filter(s => s.marks >= PASS).length;
  $("passed").textContent = passed;
  $("failed").textContent = n - passed;

  // some / every: yes-or-no questions about the whole class
  let note = students.some(s => s.marks < PASS) ? "At least one student needs support." : "Nobody is failing.";
  if (students.every(s => s.marks >= 75)) note = "Everyone scored 75 or above!";
  $("classNote").textContent = n ? note : "Add a student to see results.";

  // column chart: one column per student
  $("chart").replaceChildren(...students.map(s => {
    const col = make("div", s.marks >= PASS ? "col" : "col fail", "");
    const plot = make("div", "plot", ""), fill = make("i", "", "");
    fill.style.height = s.marks + "%";
    plot.append(fill);
    col.append(make("b", "", s.marks), plot, make("span", "", s.name));
    return col;
  }));

  // donut chart: the green share is the pass percentage
  const share = n ? passed / n * 100 : 0;
  $("donut").style.background = n ? `conic-gradient(var(--good) ${share}%, var(--bad) 0)` : "var(--line)";
  $("legend").textContent = `Green: ${passed} passed. Red: ${n - passed} failed.`;
  $("donut").setAttribute("aria-label", $("legend").textContent);

  const bands = [["Below 40", 0, 40], ["40 to <60", 40, 60], ["60 to <75", 60, 75], ["75–100", 75, 101]];
  $("bands").replaceChildren(...bands.map(([label, from, to]) => {
    const count = students.filter(s => s.marks >= from && s.marks < to).length;
    const row = make("div", "band", ""), bar = make("div", "bar", ""), fill = make("i", "", "");
    fill.style.width = (n ? count / n * 100 : 0) + "%";
    bar.append(fill);
    row.append(make("span", "", label), bar, make("b", "", count));
    return row;
  }));

  const ranked = [...students].sort((a, b) => b.marks - a.marks).slice(0, 3);
  $("best").replaceChildren(...ranked.map(s => make("li", "", s.name + " (" + s.marks + ")")));
  const weak = students.filter(s => s.marks < PASS).map(s => s.name + " (" + s.marks + ")");
  $("support").textContent = weak.join(", ") || (n ? "Nobody is below the pass mark." : "No students yet.");
}

function resetForm() {
  $("form").reset();
  editId = null;
  $("save").textContent = "Add student";
  $("formTitle").textContent = "Add student";
  $("error").textContent = "";
}

function startEdit(s) {
  resetForm();
  editId = s.id;
  $("name").value = s.name;
  $("marks").value = s.marks;
  $("save").textContent = "Save changes";
  $("formTitle").textContent = "Edit student";
  $("drawer").showModal();
}

function remove(s) {
  removed = { student: s, index: students.indexOf(students.find(x => x.id === s.id)) };
  deleteStudent(s.id);
  if (editId === s.id) resetForm();
  $("undoText").textContent = "Deleted " + s.name + ".";
  $("undoBox").hidden = false;
  persist();
  render();
}

$("undo").onclick = () => {
  const s = removed.student;
  // the old id may have been reused since the delete
  if (students.some(x => x.id === s.id)) s.id = Math.max(...students.map(x => x.id)) + 1;
  students.splice(removed.index, 0, s);
  $("undoBox").hidden = true;
  persist();
  render();
};

$("form").onsubmit = e => {
  e.preventDefault();
  const name = $("name").value.trim(), raw = $("marks").value, marks = Number(raw);
  let error = "";
  if (name.length < 3) error = "Enter a name with at least 3 characters.";
  else if (raw === "" || marks < 0 || marks > 100) error = "Enter marks from 0 to 100.";
  else if (students.some(s => s.id !== editId && s.name.toLowerCase() === name.toLowerCase())) error = "That student is already on the list.";
  if (error) { $("error").textContent = error; return; }

  if (editId === null) createStudent(name, marks);
  else updateStudent(editId, name, marks);
  $("drawer").close();
  resetForm();
  persist();
  render();
};

$("open").onclick = () => { resetForm(); $("drawer").showModal(); };
$("cancel").onclick = () => $("drawer").close();
$("drawer").onclose = resetForm;
$("search").oninput = render;
$("sort").onchange = render;

function showView() {
  const dash = location.hash !== "#students";
  $("dash").hidden = !dash;
  $("manage").hidden = dash;
  $("tabDash").toggleAttribute("aria-current", dash);
  $("tabStudents").toggleAttribute("aria-current", !dash);
}
window.addEventListener("hashchange", showView);
showView();
render();

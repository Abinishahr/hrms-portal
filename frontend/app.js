const NAV = [["house","Overview Dashboard"],["id-card","Employee Management"],["chart-line","Employee Performance"],["list-checks","Master Task Tracker"],null,["users","Client Management"],["calendar-days","Event Calendar"],["calendar-clock","Content Scheduling"],["store","Vendor Management"],["wallet","Finance & Payments"],null,null,["chart-column","Reports & Analytics"],["settings","Settings"],["handshake","Collaboration"]];
const $ = s => document.querySelector(s);
const esc = v => String(v).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const icon = n => `<i data-lucide="${n}"></i>`;
const tag = t => `<span class="tag ${/Await/.test(t) ? "blue" : t === "High" ? "red" : /Poster/.test(t) ? "pub" : ""}">${esc(t)}</span>`;
const head = (t, s, r = "") => `<div class="row"><div><h2>${t}</h2><small>${s}</small></div>${r}</div>`;
const list = (title, rows, right, note = "") => `<div class="card"><h2>${title}</h2><br>${rows.map(r => `<div class="line"><span>${esc(r[0])}</span>${right(r[1])}</div>`).join("")}<br><small>${note}</small></div>`;

function overview(d) {
  let at = 0;
  const total = d.status.reduce((a, s) => a + s[1], 0);
  const slices = d.status.map(([, n, c]) => `${c} ${at / total * 100}% ${(at += n) / total * 100}%`).join();
  const max = Math.max(...d.departments.map(x => x[1]));
  return `<div class="row"><div><h1>Overview Dashboard</h1><small>Studio Vibes &amp; High Click Studio · Primary source: Master Task Tracker (${total} records) &amp; Employee Performance Workbook</small></div><button onclick="location.hash=3">Open Master Tracker</button></div>
  <div class="warn" ${total === 74 ? "" : "hidden"}>${icon("triangle-alert")}<div><b>Data Verification Warning: Tracker Count Mismatch (74 vs 79)</b><br>The source Excel Visual Dashboard reports <b>79</b> total tasks (10 completed, 50 pending, 2 awaiting client), whereas the <b>Master Task Tracker &amp; Chart Data</b> contain exactly <b>74</b> verified records (5 completed, 4 in progress, 48 pending, 4 awaiting client, 12 not started, 1 blocked). This portal uses the verified <b>74</b> count as the primary source.</div><button onclick="location.hash=3">Verify 74 Records</button></div>
  ${reminders(d.content)}${siteSummary(d.collab)}
  <div class="g4">${d.stats.map(([l, v, n, x]) => `<div class="card stat"><div class="row"><span>${l}</span>${x[0] === "#" ? `<span class="dot" style="background:${x}"></span>` : /^[A-Z]/.test(x) ? tag(x) : icon(x)}</div><div class="row"><strong>${v}</strong><small>${n}</small></div></div>`).join("")}</div>
  <div class="g2"><div class="card">${head("Task Status Distribution", "Click any status to open filtered tracker", `<span class="mono">n = ${total}</span>`)}<br><div class="row"><div class="donut" style="background:conic-gradient(${slices})"><div><b>${total}</b><small>Total Tasks</small></div></div><div class="legend">${d.status.map(([l, n, c]) => `<p><span><span class="dot" style="background:${c}"></span> ${l}</span><b>${n}</b></p>`).join("")}</div></div></div>
  <div class="card">${head("Department-wise Task Breakdown", "9 departments from CHART DATA · click a row to filter", `<small>Open Priorities: <b style="color:#b23434">${d.open[0]} High</b> · ${d.open[1]} Med · ${d.open[2]} Low</small>`)}<br>${d.departments.map(([l, n, p], i) => `<div class="bar"><span>${l}</span><u><s style="width:${n / max * 100}%;${i ? (l === "Operations" ? "background:#1e8763" : "") : "background:#252b3b"}"></s></u><span class="mono">${n} (${p}%)</span></div>`).join("")}</div></div>
  <div class="g32"><div class="card">${head("High-Priority Open Tasks", "5 tasks flagged High in Master Task Tracker", `<a href="#3"><b>View all</b></a>`)}<table><tr><th>ID</th><th>Project / Client</th><th>Work</th><th>Status</th></tr>${d.tasks.map(t => `<tr><td><b>${t[0]}</b></td><td>${esc(t[1])}</td><td>${esc(t[2])}</td><td>${tag(t[3])}</td></tr>`).join("")}</table></div>
  <div class="card">${head("Employee Performance", "Nov 24–27 workbook · Task avg vs HR obs", "<b>Details</b>")}<br>${d.people.map(([n, r, a, h]) => `<div class="line"><div><b>${esc(n)}</b><small>${esc(r)}</small></div><div class="mono">${a} / 5 avg<small style="color:${h >= 3 ? "#1e8763" : h < 2 ? "#8a5b0c" : "#6b7280"}">HR Obs: ${h} / 5</small></div></div>`).join("")}</div></div>
  <div class="g3">${list("Upcoming Events (Dec 2026)", d.events, v => `<span class="mono">${v}</span>`, "Time &amp; location: To Be Confirmed")}${list("Pending Client Follow-ups", d.followups, tag)}${list("Recruitment &amp; Joining", d.recruitment, tag, "Candidate counts: Not Provided in source")}</div>`;
}

function employees(d) {
  const options = (all, col) => `<option value="">${all}</option>` + [...new Set(d.rows.map(r => r[col]))].map(v => `<option>${esc(v)}</option>`).join("");
  return `<div><small>Dashboard / <b>Employee Management</b></small><h1>Employee Directory</h1><small>${d.rows.length} active employees from the HR Performance Workbook · Existing Employee IDs marked Unavailable (auto-generated for new records only)</small></div>
  <div class="card filters">Department <select id="dep">${options("All Departments", 2)}</select> Designation <select id="des">${options("All Designations", 1)}</select><span class="mono" id="count"></span></div>
  <div class="card flush"><table class="emp"><thead><tr>${["Employee ID","Employee Name","Designation","Department","Task Count","Avg Task Rating","HR Observation","Status","Actions"].map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody id="rows"></tbody></table></div>`;
}

function filterEmployees(d) {
  const search = $("header input"), dep = $("#dep"), des = $("#des");
  const draw = () => {
    const q = search.value.toLowerCase();
    const rows = d.rows.filter(r => (!dep.value || r[2] === dep.value) && (!des.value || r[1] === des.value) && `${r[0]} ${r[1]}`.toLowerCase().includes(q));
    $("#count").textContent = `${rows.length} employees`;
    $("#rows").innerHTML = rows.map(r => { const [n, role, dp, count, avg, hr, id] = r, i = d.rows.indexOf(r); return  `<tr><td class="id">${id || "Not<br>Provided"}</td><td><b>${esc(n)}</b></td><td>${esc(role)}</td><td class="muted">${esc(dp)}</td><td class="num">${count}</td><td class="num">${avg} / 5</td><td class="num">${hr} / 5</td><td><span class="tag green">Active</span></td><td class="act"><a data-view="${i}">View<br>Profile</a><a data-edit="${i}">Edit</a>${del("employees", i)}</td></tr>`; }).join("");
  };
  search.oninput = dep.onchange = des.onchange = draw;
  draw();
  $("#rows").onclick = e => {
    const { view, edit } = e.target.closest("a")?.dataset || {};
    if (view) employeeForm(d.rows[view], +view, true);
    if (edit) employeeForm(d.rows[edit], +edit);
  };
  $("header .dark").onclick = () => employeeForm([], null);
}

function employeeForm(row, i, readOnly) {
  const fields = [["Employee Name"], ["Designation"], ["Department"], ["Task Count", 'type="number" min="0" step="1"'], ["Avg Task Rating", 'type="number" min="0" max="5" step="0.1"'], ["HR Observation", 'type="number" min="0" max="5" step="0.1"']];
  const box = document.createElement("dialog");
  box.innerHTML = `<form><h2>${readOnly ? "Employee Profile" : i === null ? "Add Employee" : "Edit Employee"}</h2>${fields.map(([l, a], k) => `<label>${l}<input ${a || ""} required ${readOnly ? "readonly" : ""} value="${esc(row[k] ?? "")}"></label>`).join("")}<p class="error"></p><div class="row"><button type="button">Close</button>${readOnly ? "" : '<button class="dark">Save</button>'}</div></form>`;
  document.body.append(box);
  box.onclose = () => box.remove();
  box.querySelector("[type=button]").onclick = () => box.close();
  box.querySelector("form").onsubmit = async e => {
    e.preventDefault();
    try {
      const r = await fetch(`${API_URL}/api/employees/`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ i, row: [...box.querySelectorAll("input")].map(x => x.value) }) });
      if (!r.ok) throw new Error((await r.json()).error);
      box.close();
      show();
    } catch (err) {
      box.querySelector(".error").textContent = err.message;
    }
  };
  box.showModal();
}

const STATUSES = ["Pending", "Not Started", "Completed", "In Progress", "Awaiting Client", "Blocked"];
const PRIORITIES = ["High", "Medium", "Low"];
const CATEGORIES = ["Zero APMS", "High Click", "Contest", "HR", "Events", "Clients", "Vendor", "Finance", "Operations", "Collaboration", "Content"];
const tid = i => "T" + String(i).padStart(3, "0");
const badge = s => `<span class="tag s${STATUSES.indexOf(s)}">${esc(s)}</span>`;
const opts = (list, value) => list.map(v => `<option ${v === value ? "selected" : ""}>${v}</option>`).join("");
let view = "Table";

function tracker(d) {
  const count = s => d.rows.filter(r => r[3] === s).length;
  return `<div class="row"><div><small>Dashboard / <b>Master Task Tracker</b></small><h1>Master Task Tracker ${(ids => ids.length ? `(${tid(ids[0])}–${tid(ids.at(-1))})` : "")(d.rows.flatMap((r, i) => r[3] === "Deleted" ? [] : [i]))}</h1></div><div class="chips"><span class="tag">Total: ${d.rows.filter(r => r[3] !== "Deleted").length}</span><span class="tag s2">Done: ${count("Completed")}</span><span class="tag s0">Pending: ${count("Pending")}</span><span class="tag s5">Blocked: ${count("Blocked")}</span></div></div>
  <div class="card filters"><select id="fc"><option value="">All Categories</option>${opts(CATEGORIES)}</select><select id="fs"><option value="">All Statuses</option>${opts(STATUSES)}</select><select id="fp"><option value="">All Priorities</option>${opts(PRIORITIES)}</select><button id="reset">Reset</button><span class="mono" id="count"></span></div><div id="list"></div>`;
}

function filterTasks(d) {
  const search = $("header input"), boxes = ["#fc", "#fs", "#fp"].map($);
  const draw = () => {
    const [c, s, p] = boxes.map(b => b.value), q = search.value.toLowerCase();
    const found = d.rows.map((r, i) => [r, i]).filter(([r, i]) => r[3] !== "Deleted" && (!c || r[0] === c) && (!s || r[3] === s) && (!p || r[4] === p) && `${tid(i)} ${r[1]} ${r[2]}`.toLowerCase().includes(q));
    $("#count").textContent = `Showing ${found.length} of ${d.rows.filter(r => r[3] !== "Deleted").length} tasks`;
    $("#list").innerHTML = view === "Table"
      ? `<div class="card flush"><table class="emp tasks"><tr>${["Task ID", "Category", "Project / Client", "Work", "Status", "Priority", "Assigned", "Due Date", "Action"].map(h => `<th>${h}</th>`).join("")}</tr>${found.map(([r, i]) => `<tr><td class="num">${tid(i)}</td><td class="muted">${esc(r[0])}</td><td><b>${esc(r[1])}</b></td><td>${esc(r[2])}</td><td>${badge(r[3])}</td><td><span class="tag ${r[4]}">${r[4]}</span></td><td class="muted">${esc(r[5] || "Not Assigned")}</td><td class="id">${esc(r[6] || "Not Provided")}</td><td><button data-i="${i}">Edit</button> ${del("tasks", i)}</td></tr>`).join("")}</table></div>`
      : `<div class="kanban">${STATUSES.map(st => `<div><h2>${st}</h2>${found.filter(([r]) => r[3] === st).map(([r, i]) => `<button class="card" data-i="${i}"><small>${tid(i)} · ${esc(r[1])}</small>${esc(r[2])}</button>`).join("")}</div>`).join("")}</div>`;
  };
  boxes.forEach(b => b.onchange = draw);
  search.oninput = draw;
  $("#reset").onclick = () => { boxes.forEach(b => b.value = ""); search.value = ""; draw(); };
  $("#list").onclick = e => { const b = e.target.closest("[data-i]"); if (b) taskForm(d.rows[b.dataset.i], +b.dataset.i); };
  $("header .dark").onclick = () => taskForm([], null);
  $("#views").onclick = e => {
    if (!e.target.value) return;
    view = e.target.value;
    [...$("#views").children].forEach(b => b.classList.toggle("dark2", b.value === view));
    draw();
  };
  draw();
}

function taskForm(row, i) {
  const text = (l, k, req) => `<label>${l}<input ${req ? "required" : ""} value="${esc(row[k] ?? "")}" data-k="${k}"></label>`;
  const pick = (l, k, list, def) => `<label>${l}<select data-k="${k}">${opts(list, row[k] ?? def)}</select></label>`;
  const box = document.createElement("dialog");
  box.innerHTML = `<form><h2>${i === null ? "Add Task" : "Edit " + tid(i)}</h2>${pick("Category", 0, CATEGORIES)}${text("Project / Client", 1, 1)}${text("Work", 2, 1)}${pick("Status", 3, STATUSES)}${pick("Priority", 4, PRIORITIES, "Medium")}${text("Assigned", 5)}${text("Due Date", 6)}<p class="error"></p><div class="row"><button type="button">Close</button><button class="dark">Save</button></div></form>`;
  document.body.append(box);
  box.onclose = () => box.remove();
  box.querySelector("[type=button]").onclick = () => box.close();
  box.querySelector("form").onsubmit = async e => {
    e.preventDefault();
    try {
      const r = await fetch(`${API_URL}/api/tasks/`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ i, row: [...box.querySelectorAll("[data-k]")].map(x => x.value) }) });
      if (!r.ok) throw new Error((await r.json()).error);
      box.close();
      show();
    } catch (err) {
      box.querySelector(".error").textContent = err.message;
    }
  };
  box.showModal();
}

function clients(d) {
  return `<div class="row"><div><small>Dashboard / <b>Client Management</b></small><h1>Client Management / CRM</h1><small>${d.rows.length} client records from Excel · Master Task Tracker IDs (T037–T061) preserved as primary task references without duplication.</small></div><select id="status"><option value="">All Statuses</option>${opts(STATUSES)}</select></div><div class="clients" id="cards"></div>`;
}

function filterClients(d) {
  const search = $("header input"), status = $("#status");
  const draw = () => {
    const q = search.value.toLowerCase();
    $("#cards").innerHTML = d.rows.map((r, i) => {
      const [name, type, summary, payment, note] = r;
      const tasks = d.tasks.filter(t => t[1] === name);
      if (status.value && !tasks.some(t => t[3] === status.value)) return "";
      if (!`${name} ${type} ${tasks.map(t => t[0]).join(" ")}`.toLowerCase().includes(q)) return "";
      const done = tasks.filter(t => t[3] === "Completed").length, pct = tasks.length ? Math.round(done / tasks.length * 100) : 0;
      return `<div class="card client"><div class="row top"><div><h2>${esc(name)}</h2><small>${esc(type)}</small></div><small class="mono">${done}/${tasks.length} tasks (${pct}%)</small></div><p>${esc(summary)}</p><u><s style="width:${pct}%"></s></u><div class="jobs">${tasks.map(t => `<div class="line"><span><span class="id">${t[0]}</span> ${esc(t[2])}</span>${badge(t[3])}</div>`).join("")}${!tasks.length && note ? `<small><i>${esc(note)}</i></small>` : ""}</div><div class="row foot"><small>${esc(payment)}</small><span>${del("clients", i)} <button data-i="${i}">Open Client Profile</button></span></div></div>`;
    }).join("");
  };
  search.oninput = status.onchange = draw;
  $("#cards").onclick = e => { const b = e.target.closest("[data-i]"); if (b) clientForm(d.rows[b.dataset.i], +b.dataset.i); };
  $("header .dark").onclick = () => clientForm([], null);
  draw();
}

function clientForm(row, i) {
  const box = document.createElement("dialog");
  box.innerHTML = `<form><h2>${i === null ? "Add Client" : "Client Profile"}</h2>${["Client Name", "Work Type", "Summary", "Payment Status", "Note"].map((l, k) => `<label>${l}<input ${k < 2 ? "required" : ""} ${k === 0 && i !== null ? "readonly" : ""} value="${esc(row[k] ?? "")}"></label>`).join("")}<p class="error"></p><div class="row"><button type="button">Close</button><button class="dark">Save</button></div></form>`;
  document.body.append(box);
  box.onclose = () => box.remove();
  box.querySelector("[type=button]").onclick = () => box.close();
  box.querySelector("form").onsubmit = async e => {
    e.preventDefault();
    try {
      const r = await fetch(`${API_URL}/api/clients/`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ i, row: [...box.querySelectorAll("input")].map(x => x.value) }) });
      if (!r.ok) throw new Error((await r.json()).error);
      box.close();
      show();
    } catch (err) {
      box.querySelector(".error").textContent = err.message;
    }
  };
  box.showModal();
}

const del = (page, i) => `<button class="remove" data-del="${page}:${i}">Delete</button>`;
document.addEventListener("click", e => {
  const b = e.target.closest("[data-del]");
  if (!b) return;
  const [page, i] = b.dataset.del.split(":");
  const confirm = prompt("Type EKA to delete");
  if (confirm !== null) post("delete", { page, i: +i, confirm });
});

const todayLabel = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const HEADER = $("header").innerHTML.replace("19 Dec 2026", todayLabel());
// keep the date in the top bar correct, even if the page stays open past midnight
function refreshDate() {
  const chip = $("header .date");
  const text = [...(chip?.childNodes || [])].filter(n => n.nodeType === 3).pop();
  if (text && text.nodeValue !== todayLabel()) text.nodeValue = todayLabel();
}
setInterval(refreshDate, 15000);
document.addEventListener("visibilitychange", refreshDate);

async function profile() {
  const r = await fetch(`${API_URL}/api/pages/settings/`);
  if (!r.ok) return;
  const d = await r.json(), name = d.values[1] || "Not Provided";
  document.querySelectorAll(".av").forEach(a => a.textContent = name.slice(0, 2).toUpperCase());
  $(".me b").textContent = name;
  $(".me small").textContent = d.role || "HR & CRM Lead";
  if ($(".user")) $(".user").textContent = `${name} ⌄`;
}

async function show() {
  const i = +location.hash.slice(1) || 0;
  if (!NAV[i]) { location.hash = 0; return; }
  $("nav").innerHTML = [0,1,2,3,5,6,7,8,14,9,12,13].map(k => { const [ic, n] = NAV[k]; return `<a href="#${k}" class="${k === i ? "on" : ""}">${icon(ic)}${n}</a>`; }).join("");
  $("header").innerHTML = HEADER;
  refreshDate();
  $("header").classList.toggle("short", [1, 3, 5].includes(i));
  if (i === 5) {
    $("header input").placeholder = "Search clients, work type, or Task ID (T037–T061)...";
    $("header .dark").innerHTML = `${icon("user-plus")} Add Client`;
  }
  if (i === 3) {
    $("header input").placeholder = "Search T000–T073, client, work, or next action...";
    $("header .date").outerHTML = `<span id="views">${["Table", "Kanban"].map(v => `<button value="${v}" class="${v === view ? "dark2" : ""}">${v}</button>`).join("")}</span>`;
    $("header .dark").textContent = "+ Add Task";
  }
  if (i === 1) {
    $("header input").placeholder = "Search employees by name or role...";
    $("header .dark").innerHTML = `${icon("user-plus")} Add Employee`;
  }
  const x = EXTRA[i];
  if (x) {
    $("header").classList.add("short");
    $("header label").outerHTML = `<span class="source">${x.title}</span>`;
    $("header .dark").textContent = x.button;
    if (i === 6 || x.noDate) $("header .date").remove();
  }
  if (![0, 1, 3, 5].includes(i) && !x) $("main").innerHTML = `<h1>${NAV[i][1]}</h1><div class="card">This screen is not built yet.</div>`;
  else try {
    const r = await fetch(`${API_URL}/api/pages/${x ? x.key : ["overview", "employees", "", "tasks", "", "clients"][i]}/`);
    if (!r.ok) throw new Error(r.status);
    const d = await r.json();
    if (i !== (+location.hash.slice(1) || 0)) return;
    $("main").innerHTML = (x ? x.render : [overview, employees, null, tracker, null, clients][i])(d);
    x?.bind(d);
    if (i === 1) filterEmployees(d);
    if (i === 3) filterTasks(d);
    if (i === 5) filterClients(d);
  } catch (e) {
    $("main").innerHTML = "<p>Could not reach the API. Check config.js and FRONTEND_URL, then reload.</p>";
  }
  lucide.createIcons();
  profile().catch(() => {});
}
addEventListener("hashchange", show);
show();

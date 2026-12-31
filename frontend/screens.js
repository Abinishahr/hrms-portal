// Performance and Event Calendar
let person = 0, agenda = false;

function popup(title, fields, url, body) {
  const box = document.createElement("dialog");
  box.innerHTML = `<form><h2>${title}</h2>${fields.map(([l, a = "", options]) => `<label>${l}${options ? `<select>${opts(options)}</select>` : `<input ${a === "?" ? "" : "required " + a}>`}</label>`).join("")}<p class="error"></p><div class="row"><button type="button">Close</button><button class="dark">Save</button></div></form>`;
  document.body.append(box);
  box.onclose = () => box.remove();
  box.querySelector("[type=button]").onclick = () => box.close();
  box.querySelector("form").onsubmit = async e => {
    e.preventDefault();
    if (await post(url, body([...box.querySelectorAll("input,select")].map(x => x.value)), box.querySelector(".error"))) box.close();
  };
  box.showModal();
}

async function post(url, body, error) {
  try {
    const r = await fetch(`${API_URL}/api/${url}/`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error((await r.json()).error);
    show();
    return true;
  } catch (e) {
    if (error) error.textContent = e.message; else alert(e.message);
  }
}

const crumb = (name, title, sub = "") => `<div><small>Dashboard / <b>${name}</b></small><h1>${title}</h1><small>${sub}</small></div>`;

function performance(d) {
  person = Math.min(person, d.employees.length - 1);
  const [name, role, , count, avg, hr] = d.employees[person];
  const rows = d.rows.filter(r => r[0] === name), note = d.notes[name];
  return `${crumb("Employee Performance", "Employee Performance Management", "Task ratings are estimated from HR observations; work counts are not performance scores.")}
  <div class="people">${d.employees.map((e, k) => `<button class="card ${k === person ? "on" : ""}" data-p="${k}"><b>${esc(e[0])}</b> · ${e[3]} tasks<small>${esc(e[1])}</small>Task Avg: ${e[4]}/5 HR: ${e[5]}/5</button>`).join("")}</div>
  <div class="card">${head(esc(name) + " — Task Performance", `${esc(role)} · Tasks Recorded: ${count} · Avg Task Rating: ${avg}/5 · Overall HR Observation: ${hr}/5`, '<button id="comment">Add HR Comment / Rating</button>')}<table><tr><th>Work / Task</th><th>Rating (/5)</th><th>Reported Work Details</th><th>Source</th><th>Action</th></tr>${rows.map(r => `<tr><td><b>${esc(r[1])}</b></td><td class="num">${esc(r[2])} / 5</td><td class="muted">${esc(r[3])}</td><td><span class="tag s1">${esc(r[4])}</span></td><td>${del("performance", d.rows.indexOf(r))}</td></tr>`).join("") || '<tr><td colspan="4">No task records entered yet.</td></tr>'}</table></div>
  ${note ? `<div class="g3 two"><div class="card"><h2>HR Observation (Exact Workbook Text)</h2><p>${note[0]}</p></div><div class="card"><h2>Strengths &amp; Focus Areas</h2><p>${note[1]}</p><br><b class="error">Pending Submissions / Action Required</b><p>${note[2]}</p></div></div>` : ""}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
let month = new Date(2026, 11, 1);
const monthName = () => month.toLocaleString("en-GB", { month: "long", year: "numeric" });

function calendar(d) {
  const events = d.tasks.map((r, i) => {
    const m = r[6].match(/^(\d{1,2}) ([A-Za-z]{3}) (\d{4})$/);
    return { id: tid(i), r, date: m && new Date(+m[3], MONTHS.indexOf(m[2]), +m[1]) };
  }).filter(e => e.r[0] === "Events" && e.r[3] !== "Deleted" && e.date).sort((a, b) => a.date - b.date);
  const inMonth = events.filter(e => e.date.getMonth() === month.getMonth() && e.date.getFullYear() === month.getFullYear());
  const list = events.filter(e => e.date >= month).map(({ id, r }) => `<div class="event">${head(`${esc(r[6])} · ${esc(r[1])}`, `Task ${id} · Priority: ${r[4]}<br>Time: To Be Confirmed · Location: To Be Confirmed`, badge(r[3]))}${del("tasks", +id.slice(1))}</div>`).join("");
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const blanks = "<div></div>".repeat((month.getDay() + 6) % 7);
  const days = Array.from({ length }, (_, k) => {
    const found = inMonth.filter(e => e.date.getDate() === k + 1);
    return `<div class="day ${found.length ? "has" : ""}">${k + 1}${found.map(e => `<span class="${e.r[4] === "High" ? "High" : "dark"}">${esc(e.r[1])} (${e.id})</span>`).join("")}</div>`;
  }).join("");
  const side = `<div class="card"><h2>Upcoming Events</h2>${list || "<p>No events from this month onwards.</p>"}</div>`;
  return `${crumb("Event Calendar", "Event Calendar · " + monthName(), `${inMonth.length} events this month from Master Task Tracker. Event times and locations remain To Be Confirmed until entered.`)}
  ${agenda ? side : `<div class="g32 cal"><div class="card month"><div class="monthnav"><button data-move="-1">‹ Previous month</button><b>${monthName()}</b><button data-move="1">Next month ›</button></div>${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(x => `<small>${x}</small>`).join("")}${blanks}${days}</div>${side}</div>`}`;
}

const EXTRA = {
  2: { key: "performance", title: "Source: Employee_Task_Performance nov2 - 5.xlsx (Nov 24–27)", button: "+ Add Evaluation", render: performance, bind(d) {
    const add = () => popup("Add Evaluation: " + esc(d.employees[person][0]), [["Work / Task"], ["Rating (/5)", 'type="number" min="0" max="5" step="0.1"'], ["Reported Work Details"]], "add/performance", ([t, r, x]) => ({ row: [d.employees[person][0], t, r, x, "HR Entry"] }));
    $("header .dark").onclick = $("#comment").onclick = add;
    $(".people").onclick = e => { const b = e.target.closest("[data-p]"); if (b) { person = +b.dataset.p; show(); } };
  } },
  6: { key: "calendar", get title() { return monthName(); }, button: "+ Add Event", render: calendar, bind() {
    $("header .dark").insertAdjacentHTML("beforebegin", `<button id="mode">${agenda ? "Month" : "Agenda"}</button>`);
    $("#mode").insertAdjacentHTML("beforebegin", '<button id="prev" title="Previous month">‹</button><button id="next" title="Next month">›</button>');
    const move = n => { month = new Date(month.getFullYear(), month.getMonth() + n, 1); show(); };
    document.querySelectorAll("[data-move]").forEach(b => b.onclick = () => move(+b.dataset.move));
    $("#prev").onclick = () => move(-1);
    $("#next").onclick = () => move(1);
    $("#mode").onclick = () => { agenda = !agenda; show(); };
    $("header .dark").onclick = () => popup("Add Event", [["Event / Client Name"], ["Date", 'type="date" min="2020-01-01" max="2100-12-31"']], "tasks", ([name, date]) => { const [y, m, day] = date.split("-").map(Number); month = new Date(y, m - 1, 1); const due = `${day} ${MONTHS[m - 1]} ${y}`; return { i: null, row: ["Events", name, "Event coordination – " + due, "Pending", "Medium", "", due] }; });
  } }
};

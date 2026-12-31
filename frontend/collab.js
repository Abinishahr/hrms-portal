// Collaboration, Finance and Content Scheduling
const SITES = ["High Click Photography", "Studio Vibes", "Zero Amphs", "Zee N Zee"];
const sum = (rows, k) => rows.reduce((a, r) => a + +r[k], 0);
let site = "";

// the brands in the list, plus any other name that already has an entry, so totals always add up
const brands = rows => [...SITES, ...new Set(rows.map(r => r[0]).filter(b => !SITES.includes(b)))];

function siteSummary(rows) {
  const line = (name, list) => [name, list.length, money(sum(list, 3)), money(sum(list, 4)), money(sum(list, 3) - sum(list, 4))];
  return `<div class="card"><h2>Brand Income</h2>${table(["Website", "Events", "Total", "Received", "Pending"], [...brands(rows).map(s => line(s, rows.filter(r => r[0] === s))), line("All Brand", rows).map(v => `<b>${v}</b>`)])}</div>`;
}

function entries(d) {
  const shown = d.rows.map((r, i) => [r, i]).filter(([r]) => !site || r[0] === site);
  return `<div class="card">${head(site || "All Brand", "Event, amount and client details")}${table(["Website", "Event", "Date", "Amount", "Received", "Pending", "Status", "Client", "Phone", "Action"],
    shown.map(([r, i]) => [r[0], esc(r[1]), esc(r[2]), money(r[3]), money(r[4]), money(r[3] - r[4]), `<span class="tag ${+r[4] >= +r[3] ? "s2" : "s0"}">${+r[4] >= +r[3] ? "Paid" : "Pending"}</span>`, esc(r[5]), esc(r[6]), `<button data-edit="${i}">Edit</button> ${del("collab", i)}`]), "No entries yet.")}</div>`;
}

const collaboration = d => `${crumb("Collaboration", "Collaboration", "Events, payments and client details for each website.")}
  <div class="chips">${["", ...SITES].map(s => `<button data-site="${s}" class="${s === site ? "dark2" : ""}">${s || "All Brand"}</button>`).join("")}</div>${siteSummary(d.rows)}${entries(d)}`;
const expenseList = exp => `<div class="card">${head("Expense", "Type a brand name, or use Total", `<div class="row"><b>Total Expense: ${money(sum(exp, 3))}</b><button class="dark" data-xadd>+ Add Expense</button></div>`)}${table(["Website", "Expense", "Date", "Amount", "Action"], exp.map((e, i) => [esc(e[0]), esc(e[1]), esc(e[2]), money(e[3]), `<button data-xedit="${i}">Edit</button> ${del("expenses", i)}`]), "No expenses yet.")}</div>`;
const payments = d => `${crumb("Finance &amp; Payments", "Finance &amp; Payments", "Income and expenses for all five websites.")}${siteSummary(d.rows)}${entries(d)}${expenseList(d.expenses || [])}`;

function editor(title, fields, page, row, i, key = "row") {
  popup(title, fields, "add/" + page, values => ({ [key]: values, i }));
  if (row) [...document.querySelector("dialog").querySelectorAll("input,select")].forEach((x, k) => x.value = row[k] ?? "");
}

const money$ = 'type="number" min="0" step="any"';
const ENTRY = [["Website", "", SITES], ["Event Name"], ["Date", 'type="date"'], ["Amount (₹)", money$], ["Amount Received (₹)", money$], ["Client Name"], ["Client Phone", "?"], ["Client Details", "?"]];
const EXPENSE = [['Brand (type a name, or "Total")'], ["Expense Item"], ["Date", 'type="date"'], ["Amount (₹)", money$]];
const POST = [["Upload Date", 'type="date"'], ["Time", 'type="time"'], ["Website", "", SITES], ["Content Title"], ["Status", "", ["Scheduled", "Posted"]]];

const today = () => new Date().toLocaleDateString("en-CA");
function reminders(rows) {
  const due = rows.filter(r => r[4] !== "Posted" && r[0] <= today());
  return due.length ? `<div class="warn">${icon("bell")}<div><b>Content to upload (${due.length})</b><br>${due.map(r => `${esc(r[3])} · ${esc(r[2])} · ${r[0] < today() ? "Overdue " + r[0] : "Today " + r[1]}`).join("<br>")}</div></div>` : "";
}
const schedule = d => `${crumb("Content Scheduling", "Content Scheduling", "Plan uploads. Reminders appear here and on the dashboard on the due date.")}${reminders(d.rows)}
  <div class="card">${head("Upload Schedule", "")}${table(["Date", "Time", "Website", "Content", "Status", "Action"], d.rows.map((r, i) => [r, i]).sort((a, b) => (a[0][0] + a[0][1]).localeCompare(b[0][0] + b[0][1])).map(([r, i]) => [...r.map(esc), `<button data-edit="${i}">Edit</button> ${del("content", i)}`]), "Nothing scheduled yet.")}</div>`;

function bindRows(d, title, fields, page) {
  const open = i => editor(title, fields, page, i === null ? (page === "collab" && site ? [site, "", "", "", "0", "", "", ""] : null) : d.rows[i], i);
  $("header .dark").onclick = () => open(null);
  document.querySelectorAll("main [data-edit]").forEach(b => b.onclick = () => open(+b.dataset.edit));
  document.querySelectorAll("[data-site]").forEach(b => b.onclick = () => { site = b.dataset.site; show(); });
}

Object.assign(EXTRA, {
  7: { key: "content", title: "Content Scheduling", button: "+ Schedule Content", render: schedule, bind: d => bindRows(d, "Schedule Content", POST, "content") },
  9: { key: "collab", title: "Finance &amp; Payments", button: "+ Add Expense", noDate: true, render: payments, bind: d => {
    bindRows(d, "Website Entry", ENTRY, "collab");
    const expense = (row, i) => editor("Expense", EXPENSE, "collab", row || ["Total"], i, "expense");
    $("header .dark").insertAdjacentHTML("beforebegin", '<button id="income">+ Add Income</button>');
    $("#income").onclick = () => editor("Website Entry", ENTRY, "collab", null, null);
    $("header .dark").onclick = () => expense(null, null);
    document.querySelector("[data-xadd]").onclick = () => expense(null, null);
    document.querySelectorAll("[data-xedit]").forEach(b => b.onclick = () => expense((d.expenses || [])[+b.dataset.xedit], +b.dataset.xedit));
  } },
  14: { key: "collab", title: "Collaboration", button: "+ Add Entry", noDate: true, render: collaboration, bind: d => bindRows(d, "Website Entry", ENTRY, "collab") }
});

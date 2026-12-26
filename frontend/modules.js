// Vendor, Finance, Reports, Settings
const task = (d, n) => d.tasks[n - 1];
const money = n => "₹" + Number(n).toLocaleString("en-IN");
const tile = (l, v) => `<div class="card stat"><span>${l}</span><br><strong>${v}</strong></div>`;
const box = (top, title, status) => status === "Deleted" ? "" : `<div class="box"><small class="id">${top}</small><b>${title}</b><br>${status ? badge(status) : ""}</div>`;
const table = (heads, rows, empty) => `<table><tr>${heads.map(h => `<th>${h}</th>`).join("")}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="${heads.length}">${empty}</td></tr>`}</table>`;
const done = all => { const rows = all.filter(r => r[3] !== "Deleted"); return `${rows.length ? Math.round(rows.filter(r => r[3] === "Completed").length / rows.length * 100) : 0}% (${rows.filter(r => r[3] === "Completed").length} of ${rows.length} tasks done)`; };
const lines = (title, rows) => `<div class="card"><h2>${title}</h2>${rows.map(([a, b]) => `<div class="line"><span>${a}</span><b>${b}</b></div>`).join("")}</div>`;

const DECISIONS = ["Final contest month", "Final dates", "North / South representative details", "Winner &amp; runner-up prize split", "Registration conditions", "Voting duration &amp; rules", "Collaboration page"];
const HINTS = ["Design poster after rules &amp; prize are confirmed", "Prepare announcement content", "Draft rules once pending decisions are confirmed", "Write the script", "Prepare voice-over format", "Prepare face-video format", "Decide collaboration page, then set up", "Define registration process &amp; conditions", "Plan the 4-hour shoot", "Define voting duration &amp; rules", "Prepare winner announcement"];
const contest = d => {
  const open = d.values.filter(v => !v).length;
  return `${crumb("Contest Planning", "Contest Planning", "Source: handwritten notebook details. Unclear items (prize split, representative &amp; ward counts) remain To Be Confirmed.")}
  <div class="warn">${icon("info")}<div><b>Data Integrity Note:</b> Winner / runner-up prize split is <b>To Be Confirmed</b>. Representative &amp; ward counts from notebook handwriting were unclear and are intentionally not entered until confirmed below.</div></div>
  <div class="g4">${[["Registration Fee", "₹500"], ["Cash Prize Pool", "₹15,000"], ["Regions", "North / South"], ["Contest Months", "Dec / Jan / Feb"], ["Shoot Duration", "4 Hours"], ["Video Format", "Voice-over / Face Video"], ["Winner Selection", "Based on number of likes"], ["Styling", "Own costumes &amp; makeup"]].map(x => tile(...x)).join("")}</div>
  <div class="card">${head("Contest Execution Workflow", "", '<span class="tag">10 Stages</span>')}<div class="flow five">${["Contest Planning", "Rules &amp; Prize Confirmation", "Poster Design", "Content Preparation", "Script &amp; Video", "Instagram Promotion", "Registration", "4-Hour Shoot", "Poll / Likes", "Winner Announcement"].map((s, k) => box(String(k + 1).padStart(2, "0"), s)).join("")}</div></div>
  <div class="g32"><div class="card">${head("Work to Prepare (T012–T022)", done(d.tasks.slice(12, 23)))}${HINTS.map((h, k) => task(d, 13 + k)[3] === "Deleted" ? "" : `<div class="line"><div><span class="id">T0${13 + k}</span> <b>${esc(task(d, 13 + k)[2])}</b><small>${h}</small></div><select data-t="${12 + k}">${opts(STATUSES, task(d, 13 + k)[3])}</select></div>`).join("")}</div>
  <div class="card">${head(`${open} Decisions Pending`, "Enter confirmed decisions below to resolve notebook ambiguities.", `<span class="tag">${open} Pending</span>`)}${DECISIONS.map((l, k) => `<label class="field">${l}<input data-v value="${esc(d.values[k])}" placeholder="Decision Pending — enter value"></label>`).join("")}</div></div>`;
};

const vendors = d => {
  const low = Math.min(...d.rows.map(r => +r[1]));
  return `${crumb("Vendor Management", "Digital LED Vendors", "Current status: Research Pending (Tasks T062–T064). Unknown vendor details and quotations are left blank until received.")}
  <div class="card">${head("Vendor Selection Pipeline", "", '<span class="tag">Research Pending</span>')}<div class="flow six">${["Vendor Search", "Contact Vendors", "Collect Quotations", "Compare Prices", "Management Approval", "Finalize Vendor"].map((s, k) => { const n = 63 + Math.floor(k / 2); return box(`T0${n - 1} · Step ${k + 1}`, s, task(d, n)[3]); }).join("")}</div></div>
  <div class="card">${head("Vendor Comparison Chart", "Unknown details are left blank. Quotations are ranked automatically once entered.")}${table(["Vendor Name", "Quotation Amount (₹)", "Service Details", "Contact Details", "Comparison", "Approval Status", "Action"], [...d.rows].sort((a, b) => a[1] - b[1]).map(r => [esc(r[0]), money(r[1]), esc(r[2]), esc(r[3]), +r[1] === low ? "Lowest quote" : "+" + money(r[1] - low), esc(r[4]), del("vendors", d.rows.indexOf(r))]), "No vendor quotations recorded yet. Vendor search &amp; quotation collection (T062–T063) are currently pending.")}</div>`;
};

const finance = d => {
  const paid = d.rows.reduce((a, r) => a + +r[2], 0), left = Math.max(10000 - paid, 0);
  const follow = [[56, "Follow up for balance payment (exact amount Not Provided)."], [61, "Verify exact paid amount from accounts / payment receipt."], [62, "Update correct amount in client records after verification."]];
  return `${crumb("Finance &amp; Payments", "Photographer Settlement — DK &amp; Client Receivables", `${left ? `Settlement PENDING — ${money(left)} is not marked as paid` : "Settlement complete"} (Tasks T065–T069). Unverified client amounts are not invented.`)}
  <div class="g4">${tile("To Be Settled (DK)", "₹10,000")}${tile("Settled So Far", money(paid))}${tile("Outstanding Balance", `<span class="error">${money(left)}</span>`)}${tile("Settlement Status", `<span class="tag">${left ? "Pending" : "Settled"} (${Math.min(Math.round(paid / 100), 100)}% settled)</span>`)}</div>
  <div class="card">${head("DK Settlement Workflow (T065–T069)", "")}<div class="flow five">${["Verify Outstanding Amount", "Check Next-Event Settlement", "Record Adjustment in Accounts", "Monthly Payment Settlement", "Maintain Monthly Records"].map((s, k) => box(`T0${66 + k}${k ? "" : " · High"}`, s, task(d, 66 + k)[3])).join("")}</div></div>
  <div class="g32"><div class="card">${head("DK Payment &amp; Adjustment Log", "")}${table(["Date", "Type", "Amount (₹)", "Note", "Action"], d.rows.map((r, i) => [esc(r[0]), esc(r[1]), money(r[2]), esc(r[3]), del("finance", i)]), "No payments or adjustments recorded yet. ₹10,000 remains pending.")}</div>
  <div class="card"><h2>Client Payment Follow-ups</h2>${follow.filter(([n]) => task(d, n)[3] !== "Deleted").map(([n, t]) => `<div class="event">${head(`${esc(task(d, n)[1])} · T0${n}`, t, badge(task(d, n)[3]))}</div>`).join("")}</div></div>`;
};

const reports = d => {
  d = { ...d, tasks: d.tasks.filter(r => r[3] !== "Deleted") };
  const kinds = ["Completed", "In Progress", "Pending", "Awaiting Client", "Not Started", "Blocked"];
  const count = (rows, s) => rows.filter(r => r[3] === s).length;
  const pct = rows => rows.length ? +(count(rows, "Completed") / rows.length * 100).toFixed(1) : 0;
  const row = (name, rows) => [`<b>${name}</b>`, ...kinds.map(s => count(rows, s)), `<b>${rows.length}</b>`, (name === "Total" ? pct(rows) : Math.round(pct(rows))) + "%"];
  const clients = d.tasks.filter(r => r[0] === "Clients"), open = d.tasks.filter(r => r[3] !== "Completed");
  return `${crumb("Reports &amp; Analytics", "Reports &amp; Analytics", "Calculated directly from CHART DATA (74 Master Task Tracker records) and the Employee Task Performance workbook.")}
  <div class="warn" ${d.tasks.length === 74 ? "" : "hidden"}>${icon("triangle-alert")}<div><b>Data Verification:</b> Master Task Tracker &amp; Chart Data record <b>74</b> tasks (5 completed, 6.8%). The legacy Visual Dashboard header displays <b>79</b> total tasks and 10 completed. All analytics below use the verified 74-record dataset.</div></div>
  <div class="card">${head(`Department-wise Task Breakdown (${d.tasks.length} Tasks)`, "")}${table(["Department", ...kinds, "Total", "% Complete"], [...CATEGORIES.map(c => row(c, d.tasks.filter(r => r[0] === c))), row("Total", d.tasks)])}</div>
  <div class="g3">${lines("Open Task Priority Distribution", PRIORITIES.map(p => [p + " Priority", open.filter(r => r[4] === p).length]))}${lines(`Client Task Breakdown (${clients.length})`, ["Completed", "Pending", "Awaiting Client", "Blocked"].map(s => [s, count(clients, s)]))}${lines("HR Performance Averages", [...d.employees].sort((a, b) => b[4] - a[4]).map(e => [`${esc(e[0])} (${esc(e[1].replace("Developer", "Dev"))})`, `${e[4]}/5 (HR ${e[5]})`]))}</div>`;
};

const settings = d => `<div class="narrow">${crumb("Settings", "Portal Settings", "Organization profile, data validation rules, and notification preferences for Studio Vibes &amp; High Click Studio.")}
  <div class="card"><h2>Organization &amp; Lead Profile</h2><div class="g3 two">${["Workspace Name", "HR &amp; CRM Lead", "Primary Contact Email", "Reporting Period"].map((l, k) => `<label class="field">${l}<input data-v value="${esc(d.values[k])}" placeholder="Not Provided"></label>`).join("")}</div></div>
  <div class="card"><h2>Data Integrity &amp; Workbook Sync</h2>${[["Use Master Task Tracker (74 records) as primary count", "Displays a verification warning when the legacy Visual Dashboard summary (79) differs."], ["Flag unprovided fields explicitly", 'Displays "Not Provided", "To Be Confirmed", or "Not Assigned" rather than estimating missing values.'], ["Separate Original Excel ratings from New HR Entries", "Preserves baseline November workbook evaluations alongside newly added HR reviews."]].map(([t, s], k) => `<label class="check"><input type="checkbox" data-v ${d.values[4 + k] ? "checked" : ""}><span><b>${t}</b><small>${s}</small></span></label>`).join("")}</div></div>`;

const values = () => [...document.querySelectorAll("main [data-v]")].map(x => x.type === "checkbox" ? x.checked : x.value);
const chip = text => $("header .dark").insertAdjacentHTML("beforebegin", `<span class="tag s1">${text}</span>`);
const go = () => location.hash = 3;

Object.assign(EXTRA, {
  7: { key: "contest", title: "Contest Planning", button: "Open Task Tracker", render: contest, bind(d) {
    $("header .dark").onclick = go;
    document.querySelectorAll("[data-t]").forEach(s => s.onchange = () => { const i = +s.dataset.t, row = [...d.tasks[i]]; row[3] = s.value; post("tasks", { i, row }); });
    document.querySelectorAll("main [data-v]").forEach(x => x.onchange = () => post("add/contest", { values: values() }));
  } },
  8: { key: "vendors", title: "Vendor Management", button: "+ Add Vendor Quote", noDate: true, render: vendors, bind() {
    $("header .dark").onclick = () => popup("Add Vendor Quote", [["Vendor Name"], ["Quotation Amount (₹)", 'type="number" min="0"'], ["Service Details"], ["Contact Details"], ["Approval Status", "", ["Pending", "Approved", "Rejected"]]], "add/vendors", row => ({ row }));
  } },
  9: { key: "finance", title: "Finance &amp; Payments", button: "+ Record Settlement", noDate: true, render: finance, bind() {
    $("header .dark").onclick = () => popup("Record Settlement", [["Date", 'type="date"'], ["Type", "", ["Payment", "Adjustment"]], ["Amount (₹)", 'type="number" min="1"'], ["Note"]], "add/finance", row => ({ row }));
  } },
  12: { key: "performance", title: "Reports &amp; Analytics", button: "", noDate: true, render: reports, bind(d) { chip(`${d.tasks.length} Verified Records`); } },
  13: { key: "settings", title: "Settings", button: "Save Preferences", noDate: true, render: settings, bind() {
    $("header .dark").onclick = async () => { if (await post("add/settings", { values: values() })) alert("Preferences saved"); };
  } }
});

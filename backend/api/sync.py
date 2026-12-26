"""Keeps Master Task Tracker and the other sections in step, in both directions.
A tracker row linked to a record carries "kind:id" as its 8th value."""
import uuid
from datetime import datetime

ORIGINAL_CLIENTS = {"Pavithra", "Jayshree", "Kanimozhi", "Thirunavukarasu", "Sathish", "Nandhini", "Reji", "Nivedita", "Pradeep", "Bharathi"}
SITES = ["High Click Photography", "Studio Vibes", "Abinisha Studio", "Zero Amphs", "Zee N Zee"]

def fmt(iso):
    try:
        d = datetime.strptime(iso, "%Y-%m-%d")
        return f"{d.day} {d:%b} {d.year}"
    except ValueError:
        return ""

def iso(text):
    try:
        return datetime.strptime(text, "%d %b %Y").strftime("%Y-%m-%d")
    except ValueError:
        return None

def money(v):
    return f"{float(v):g}"

# kind: (page, list name, record length, record -> (category, project, work, status, due))
KINDS = {
    "client": ("clients", "rows", 5, lambda r: ("Clients", r[0], r[1], None, None)),
    "vendor": ("vendors", "rows", 5, lambda r: ("Vendor", r[0], f"Quotation: {r[2]} (₹{r[1]})", {"Approved": "Completed", "Rejected": "Blocked"}.get(r[4], "Pending"), None)),
    "candidate": ("recruitment", "rows", 5, lambda r: ("HR", f"{r[1]} Hiring", f"Candidate: {r[0]} ({r[3]})", {"Selected": "Completed", "Rejected": "Blocked"}.get(r[4], "In Progress"), None)),
    "position": ("recruitment", "positions", 1, lambda r: ("HR", f"{r[0]} Hiring", "Open position", "In Progress", None)),
    "collab": ("collab", "rows", 8, lambda r: ("Collaboration", r[0], f"{r[1]} · ₹{money(r[3])} (received ₹{money(r[4])}) · {r[5]}", "Completed" if float(r[4]) >= float(r[3]) else "Pending", fmt(r[2]))),
    "content": ("content", "rows", 5, lambda r: ("Content", r[2], r[3], "Completed" if r[4] == "Posted" else "Pending", fmt(r[0]))),
}

def pull(kind, t, r):
    """Copy changes made in the tracker row t into the record r."""
    r = list(r)
    if kind == "client":
        r[0], r[1] = t[1], t[2]
    elif kind == "vendor":
        r[0], r[4] = t[1], {"Completed": "Approved", "Blocked": "Rejected"}.get(t[3], "Pending")
    elif kind == "candidate":
        r[4] = {"Completed": "Selected", "Blocked": "Rejected"}.get(t[3], "In Progress")
    elif kind == "position":
        r[0] = t[1].removesuffix(" Hiring")
    elif kind == "collab":
        if t[1] in SITES:
            r[0] = t[1]
        if t[3] == "Completed" and float(r[4]) < float(r[3]):
            r[4] = r[3]
        r[2] = iso(t[6]) or r[2]
    elif kind == "content":
        r[0], r[2], r[4] = iso(t[6]) or r[0], t[1], "Posted" if t[3] == "Completed" else "Scheduled"
    return r

def sync(page):
    """Returns True when it had to change page.data itself."""
    return pull_all(page) if page.key == "tasks" else push(page)

def pull_all(tasks):
    from .models import Page
    sources, changed = {}, False
    for t in tasks.data["rows"]:
        if len(t) < 8 or not t[7]:
            continue
        kind, uid = t[7].split(":", 1)
        key, name, size, _ = KINDS[kind]
        src = sources.get(key) or sources.setdefault(key, Page.objects.get(key=key))
        rows = src.data.setdefault(name, [])
        i = next((n for n, r in enumerate(rows) if len(r) > size and r[size] == uid), None)
        if i is None:
            t[3], t[7], changed = "Deleted", "", True
        elif t[3] == "Deleted":
            del rows[i]
            t[7], changed = "", True
        else:
            rows[i] = pull(kind, t, rows[i][:size]) + rows[i][size:]
    for src in sources.values():
        src.save()
    return changed

def push(page):
    from .models import Page
    tasks = Page.objects.get(key="tasks")
    rows, changed, edited = tasks.data["rows"], False, False
    for kind, (key, name, size, make) in KINDS.items():
        if key != page.key:
            continue
        records = page.data.setdefault(name, [])
        for r in records:
            if len(r) == size:
                r.append(uuid.uuid4().hex[:8])
                edited = True
        live = set()
        for r in records:
            link, spec = f"{kind}:{r[size]}", make(r[:size])
            live.add(link)
            cat, project, work, status, due = spec
            t = next((x for x in rows if len(x) > 7 and x[7] == link), None) or next(
                (x for x in rows if (len(x) < 8 or not x[7]) and x[3] != "Deleted" and (x[0], x[1], x[2]) == (cat, project, work)), None)
            if t is None:
                if kind == "client" and project in ORIGINAL_CLIENTS:
                    continue
                rows.append([cat, project, work, status or "Pending", "Medium", "", due or "", link])
                changed = True
                continue
            new = t[:7] + [link]
            new[1], new[2] = project, work
            if status and t[3] != "Deleted":
                new[3] = status
            if due:
                new[6] = due
            if new != t[:8]:
                t[:8] = new
                changed = True
        for t in rows:
            if len(t) > 7 and t[7].startswith(kind + ":") and t[7] not in live:
                t[3], t[7], changed = "Deleted", "", True
    if changed:
        tasks.save()
    return edited

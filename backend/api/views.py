import json
import re
from datetime import datetime
from django.db import transaction
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.http import require_GET, require_POST
from .auth import token_required
from .models import Page

STATUSES = ["Pending", "Not Started", "Completed", "In Progress", "Awaiting Client", "Blocked"]
NOTES = {"T030": " (~7 Dec 2026)", "T066": " (₹10,000)"}

def overview_tasks(data, rows):
    live = [r for r in rows if r[3] != "Deleted"]
    total = len(live) or 1
    for s in data["status"]:
        s[1] = sum(r[3] == s[0] for r in rows)
    n = {s[0]: s[1] for s in data["status"]}
    opened = [r[4] for r in live if r[3] != "Completed"]
    data["open"] = [opened.count(p) for p in ("High", "Medium", "Low")]
    st = data["stats"]
    st[0][1:3] = str(len(live)), f"{round(n['Completed'] / total * 100)}% overall completion"
    st[1][1:3] = str(n["Completed"]), f"{n['Completed'] / total * 100:.1f}% of {total} tasks"
    st[2][1] = str(n["In Progress"])
    st[3][1:3] = str(n["Pending"]), f"{n['Not Started']} Not Started · {n['Blocked']} Blocked"
    st[4][1] = str(n["Awaiting Client"])
    st[5][1:3] = str(data["open"][0]), f"{data['open'][1]} Medium · {data['open'][2]} Low open"
    for d in data["departments"]:
        done = [r[3] == "Completed" for r in live if r[0] == d[0]]
        d[1:] = len(done), round(sum(done) / len(done) * 100) if done else 0
    data["tasks"] = [[f"T{i:03}", r[1], r[2] + NOTES.get(f"T{i:03}", ""), r[3]]
                     for i, r in enumerate(rows, 1) if r[4] == "High" and r[3] not in ("Completed", "Deleted")]
    gone = {f"T{i:03}" for i, r in enumerate(rows, 1) if r[3] == "Deleted"}
    data["followups"] = [x for x in data["followups"] if not any(t in x[0] for t in gone)]
    waiting = [r[1] for r in live if r[3] == "Awaiting Client"]
    st[4][2] = " · ".join(f"{p} ({waiting.count(p)})" for p in dict.fromkeys(waiting)) or "None"
    events = []
    for i, r in enumerate(rows, 1):
        if r[0] == "Events" and r[3] not in ("Completed", "Deleted"):
            try:
                events.append((datetime.strptime(r[6], "%d %b %Y"), f"{r[1]} (T{i:03})", r[6]))
            except ValueError:
                pass
    events.sort()
    data["events"] = [[name, due] for _, name, due in events[:4]]
    st[6][1:3] = str(len(events)), "Open events"
    hr = [r for r in live if r[0] == "HR"]
    done = sum(r[3] == "Completed" for r in hr)
    st[7][1:3] = f"{round(done / len(hr) * 100) if hr else 0}%", f"{done} of {len(hr)} HR tasks done"
    ids = {"Video Editor": "T024", "Graphic Designer": "T027", "New Employee Joining": "T030"}
    data["recruitment"] = [x for x in data["recruitment"] if ids.get(x[0]) not in gone]
    opened_positions = Page.objects.get(key="recruitment").data.get("positions", [])
    data["recruitment"] += [[p[0], "Open"] for p in opened_positions]

@token_required
@require_GET
def page(request, key):
    data = get_object_or_404(Page, key=key).data
    if key == "overview":
        rows = get_object_or_404(Page, key="employees").data["rows"]
        data["people"] = [[r[0], f"{r[1]} · {r[3]} tasks", r[4], r[5]]
                          for r in sorted(rows, key=lambda r: float(r[4]), reverse=True)]
        overview_tasks(data, get_object_or_404(Page, key="tasks").data["rows"])
    if key == "clients":
        rows = get_object_or_404(Page, key="tasks").data["rows"]
        data["tasks"] = [[f"T{i:03}", r[1], r[2], r[3]] for i, r in enumerate(rows, 1) if r[0] == "Clients" and r[3] != "Deleted"]
    if key in ("recruitment", "calendar", "performance", "contest", "vendors", "finance"):
        data["tasks"] = get_object_or_404(Page, key="tasks").data["rows"]
    if key == "performance":
        data["employees"] = get_object_or_404(Page, key="employees").data["rows"]
    shift = lambda s: re.sub(r"T(\d{3})", lambda m: f"T{int(m[1]) - 1:03}", s)
    if key == "overview":
        data["followups"] = [[shift(x[0]), x[1]] for x in data["followups"]]
        data["events"] = [[shift(x[0]), x[1]] for x in data["events"]]
        data["tasks"] = [[shift(x[0]), *x[1:]] for x in data["tasks"]]
        for name in ("collab", "content"):
            data[name] = Page.objects.get(key=name).data["rows"]
    if key == "clients":
        data["rows"] = [r[:4] + [shift(r[4])] for r in data["rows"]]
        data["tasks"] = [[shift(t[0]), *t[1:]] for t in data["tasks"]]
    return JsonResponse(data)

@token_required
@require_POST
@transaction.atomic
def save_employee(request):
    if request.content_type != "application/json":
        return JsonResponse({"error": "Saving is disabled here"}, status=403)
    page = get_object_or_404(Page.objects.select_for_update(), key="employees")
    rows = page.data["rows"]
    try:
        body = json.loads(request.body)
        name, role, dept, count, avg, hr = body["row"]
        name, role, dept = (str(v).strip() for v in (name, role, dept))
        count, avg, hr = int(count), float(avg), float(hr)
        i = body.get("i")
        if not (name and role and dept and count >= 0 and 0 <= avg <= 5 and 0 <= hr <= 5):
            raise ValueError
        row = [name, role, dept, count, f"{avg:.1f}", f"{hr:.1f}"]
        if i is None:
            rows.append(row + [f"EMP{len(rows) + 1:03}"])
        else:
            if not 0 <= i < len(rows):
                raise ValueError
            rows[i] = row + rows[i][6:]
    except (ValueError, TypeError, KeyError):
        return JsonResponse({"error": "Please check the values"}, status=400)
    page.save()
    return JsonResponse({"ok": True})

@token_required
@require_POST
@transaction.atomic
def save_task(request):
    if request.content_type != "application/json":
        return JsonResponse({"error": "Saving is disabled here"}, status=403)
    page = get_object_or_404(Page.objects.select_for_update(), key="tasks")
    rows = page.data["rows"]
    try:
        body = json.loads(request.body)
        row = [str(v).strip() for v in body["row"]]
        i = body.get("i")
        if len(row) != 7 or not all(row[:3]) or row[3] not in STATUSES or row[4] not in ("High", "Medium", "Low"):
            raise ValueError
        if i is None:
            rows.append(row)
        elif 0 <= i < len(rows):
            rows[i] = row + rows[i][7:]
        else:
            raise ValueError
    except (ValueError, TypeError, KeyError):
        return JsonResponse({"error": "Please check the values"}, status=400)
    page.save()
    return JsonResponse({"ok": True})

@token_required
@require_POST
@transaction.atomic
def save_client(request):
    if request.content_type != "application/json":
        return JsonResponse({"error": "Saving is disabled here"}, status=403)
    page = get_object_or_404(Page.objects.select_for_update(), key="clients")
    rows = page.data["rows"]
    try:
        body = json.loads(request.body)
        row = [str(v).strip() for v in body["row"]]
        i = body.get("i")
        if len(row) != 5 or not all(row[:2]):
            raise ValueError
        if any(r[0].lower() == row[0].lower() for k, r in enumerate(rows) if k != i):
            return JsonResponse({"error": "A client with this name already exists"}, status=400)
        if i is None:
            rows.append(row)
        elif 0 <= i < len(rows):
            rows[i] = row + rows[i][5:]
        else:
            raise ValueError
    except (ValueError, TypeError, KeyError):
        return JsonResponse({"error": "Please check the values"}, status=400)
    page.save()
    return JsonResponse({"ok": True})

@token_required
@require_POST
@transaction.atomic
def add_entry(request, key):
    sizes = {"recruitment": 5, "performance": 5, "vendors": 5, "finance": 4, "contest": 7, "settings": 7, "collab": 8, "content": 5}
    if request.content_type != "application/json" or key not in sizes:
        return JsonResponse({"error": "Saving is disabled here"}, status=403)
    page = get_object_or_404(Page.objects.select_for_update(), key=key)
    try:
        body = json.loads(request.body)
        if "joining" in body and key == "recruitment":
            page.data["joining"] = str(body["joining"])
        elif "position" in body and key == "recruitment":
            name = str(body["position"]).strip()
            positions = page.data.setdefault("positions", [])
            if not name or name.lower() in ["video editor", "graphic designer"] + [p[0].lower() for p in positions]:
                return JsonResponse({"error": "Enter a position that is not already open"}, status=400)
            positions.append([name])
        elif key in ("contest", "settings"):
            if not isinstance(body["values"], list) or len(body["values"]) != sizes[key]:
                raise ValueError
            page.data["values"] = body["values"]
        else:
            row = [str(v).strip() for v in body["row"]]
            if len(row) != sizes[key] or not all(row[:2]):
                raise ValueError
            if key == "performance" and not 0 <= float(row[2]) <= 5:
                raise ValueError
            if key == "vendors" and not float(row[1]) >= 0:
                raise ValueError
            if key == "finance" and not float(row[2]) > 0:
                raise ValueError
            if key == "collab" and not (row[2] and float(row[3]) >= 0 and float(row[4]) >= 0):
                raise ValueError
            i = body.get("i")
            if i is None:
                page.data["rows"].append(row)
            elif 0 <= int(i) < len(page.data["rows"]):
                page.data["rows"][int(i)] = row
            else:
                raise ValueError
    except (ValueError, TypeError, KeyError):
        return JsonResponse({"error": "Please check the values"}, status=400)
    page.save()
    return JsonResponse({"ok": True})

@token_required
@require_POST
@transaction.atomic
def delete_record(request):
    lists = {"tasks": "rows", "employees": "rows", "clients": "rows", "vendors": "rows",
             "finance": "rows", "collab": "rows", "content": "rows", "performance": "rows", "recruitment": "rows", "positions": "positions"}
    try:
        body = json.loads(request.body)
        key, i = body["page"], int(body["i"])
        if body.get("confirm") != "EKA":
            return JsonResponse({"error": "Type EKA to delete"}, status=400)
        name = lists[key]
        page = Page.objects.select_for_update().get(key="recruitment" if key == "positions" else key)
        rows = page.data[name]
        if not 0 <= i < len(rows) or key == "employees" and len(rows) == 1:
            return JsonResponse({"error": "This record cannot be deleted"}, status=400)
        if key == "tasks":
            rows[i][3] = "Deleted"  # keeps the other T-numbers in place
        else:
            del rows[i]
    except (ValueError, TypeError, KeyError):
        return JsonResponse({"error": "Please check the values"}, status=400)
    page.save()
    return JsonResponse({"ok": True})

from django import forms
from django.contrib import admin
from django.shortcuts import redirect
from django.urls import reverse
from .models import SECTION_MODELS, Page

STATUS = ["Pending", "Not Started", "Completed", "In Progress", "Awaiting Client", "Blocked"]
PRIORITY = ["High", "Medium", "Low"]

def table(title, columns, key="rows", keep=None, grow=True):
    return {"title": title, "columns": columns.split(",") if isinstance(columns, str) else columns,
            "key": key, "keep": keep, "grow": grow}

def cells(title, labels, key="values", start=0):
    return {"title": title, "cells": labels, "key": key, "start": start}

TASK = ["Category", "Project / Client", "Work", ("Status", STATUS), ("Priority", PRIORITY), "Assigned?", "Due Date?"]
def tasks(title, keep=None):
    # Screens find tasks by position (T001...), so rows are never deleted here
    return table(title, TASK, keep=keep, grow=keep is None)

EMPLOYEE = ["Name", "Designation", "Department", ("Task Count", int), ("Avg Rating", float), ("HR Observation", float)]
PROFILE = ["Workspace Name", "HR & CRM Lead", "Contact Email", "Reporting Period",
           ("Use 74 records as primary", bool), ("Flag unprovided fields", bool), ("Separate Excel ratings", bool)]

SITES = ["High Click Photography", "Studio Vibes", "Abinisha Studio", "Zero Amphs", "Zee N Zee"]
COLLAB = [("Website", SITES), "Event", "Date", ("Amount", float), ("Received", float), "Client", "Phone?", "Details?"]

SECTIONS = {
    "Overview Dashboard": ("overview", [table("Upcoming Events", "Event,Date", "events"),
        table("Client Follow-ups", "Follow-up,Badge", "followups"), table("Recruitment and Joining", "Item,Badge", "recruitment")]),
    "Employee Directory": ("employees", [table("Employees", EMPLOYEE)]),
    "Employee Performance Management": ("performance", [table("Task evaluations", ["Employee", "Work / Task", ("Rating", float), "Details?", "Source"])]),
    "Master Task Tracker": ("tasks", [tasks("All tasks")]),
    "Recruitment Management": ("recruitment", [table("New open positions", "Position", "positions"), table("Candidates", "Name,Position,Contact?,Stage,Status"), cells("Joining", ["Confirmed date"], "joining", None)]),
    "Client Management": ("clients", [table("Clients", "Name,Work Type,Summary?,Payment Status?,Note?")]),
    "Event Calendar": ("tasks", [tasks("Events", lambda i, r: r[0] == "Events")]),
    "Content Scheduling": ("content", [table("Schedule", ["Date", "Time", ("Website", SITES), "Content", ("Status", ["Scheduled", "Posted"])])]),
    "Vendors Management": ("vendors", [table("Quotations", ["Vendor", ("Amount", float), "Service?", "Contact?", ("Approval", ["Pending", "Approved", "Rejected"])])]),
    "Finance and Payments": ("collab", [table("Website amounts", COLLAB)]),
    "Collaboration": ("collab", [table("Website entries", COLLAB)]),
    "Reports and Analytics": ("tasks", [tasks("Reports are calculated from these tasks")]),
    "Settings": ("settings", [cells("Portal settings", PROFILE)]),
    "Profile": ("settings", [cells("Name", ["Name"], "values", 1), cells("Job title", ["Role"], "role", None)]),
}

def make_field(spec, value):
    label, kind = spec if isinstance(spec, tuple) else (spec, str)
    label = label.rstrip("?")
    if isinstance(kind, list):
        return forms.ChoiceField(label=label, choices=[("", "-")] + [(c, c) for c in kind], required=False, initial=value)
    if kind is bool:
        return forms.BooleanField(label=label, required=False, initial=value)
    options = {"label": label, "required": False, "initial": value}
    if kind is int:
        return forms.IntegerField(min_value=0, **options)
    if kind is float:
        return forms.FloatField(min_value=0, **options)
    return forms.CharField(**options)

class SectionAdmin(admin.ModelAdmin):
    section = None

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False

    def changelist_view(self, request, extra_context=None):
        page = Page.objects.get(key=SECTIONS[self.section][0])
        meta = self.model._meta
        return redirect(reverse(f"admin:{meta.app_label}_{meta.model_name}_change", args=[page.pk]))

    def build(self, data):
        fields, groups, plan = {}, [], []
        for b, block in enumerate(SECTIONS[self.section][1]):
            names = []
            if "cells" in block:
                for k, spec in enumerate(block["cells"]):
                    name = f"c{b}_{k}"
                    value = data.get(block["key"], "")
                    if block["start"] is not None:
                        value = value[block["start"] + k]
                    fields[name] = make_field(spec, value)
                    if isinstance(fields[name], forms.CharField):
                        fields[f"del{b}c{k}"] = forms.BooleanField(label="Delete", required=False)
                        names.append((name, f"del{b}c{k}"))
                    else:
                        names.append(name)
                groups.append((block["title"], {"fields": names}))
                plan.append((block, [n if isinstance(n, str) else n[0] for n in names]))
                continue
            rows = data.get(block["key"], [])
            shown = [i for i, r in enumerate(rows) if (not block["keep"] or block["keep"](i, r))
                     and not (block["columns"] is TASK and r[3] == "Deleted")]
            if block["grow"]:
                shown.append(None)
            for i in shown:
                line = [f"t{b}_{'new' if i is None else i}_{k}" for k in range(len(block["columns"]))]
                for k, (name, spec) in enumerate(zip(line, block["columns"])):
                    fields[name] = make_field(spec, None if i is None else rows[i][k])
                if i is None:
                    names.append(tuple(line))
                else:
                    fields[f"del{b}x{i}"] = forms.BooleanField(label="Delete", required=False)
                    names.append((*line, f"del{b}x{i}"))
                plan.append((block, (i, line)))
            hint = "The last empty line adds a new record." if block["grow"] else ""
            groups.append((block["title"], {"fields": names, "description": hint}))
        fields["confirm_delete"] = forms.CharField(label="Type EKA to delete", required=False)
        groups.append(("Confirm delete", {"fields": ["confirm_delete"],
                                          "description": "Needed only when you are deleting something."}))
        return fields, groups, plan

    def get_fieldsets(self, request, obj=None):
        return self.build(obj.data)[1]

    def get_form(self, request, obj=None, change=False, **kwargs):
        fields, _, plan = self.build(obj.data)

        def plan_index(block):
            return SECTIONS[self.section][1].index(block)

        def clean(form):
            data = form.cleaned_data
            ticked = any(v for k, v in data.items() if k.startswith("del"))
            cleared = any(item[0] is not None and all(data.get(n) in (None, "") for n in item[1])
                          for block, item in plan if "cells" not in block)
            if (ticked or cleared) and data.get("confirm_delete") != "EKA":
                form.add_error("confirm_delete", "Type EKA to confirm the delete")
            for block, item in plan:
                if "cells" in block:
                    continue
                i, line = item
                if data.get(f"del{plan_index(block)}x{i}"):
                    continue
                filled = any(data.get(n) not in (None, "") for n in line)
                if not filled and i is None:
                    continue
                for n, spec in zip(line, block["columns"]):
                    label = spec[0] if isinstance(spec, tuple) else spec
                    if not label.endswith("?") and data.get(n) in (None, ""):
                        if not filled and block["grow"]:
                            continue  # a fully cleared line deletes the record
                        form.add_error(n if n in data else None, f"{label} is required")
            if self.section == "Employee Directory" and not any(
                    data.get(line[0]) and not data.get(f"del0x{i}") for _, (i, line) in plan):
                raise forms.ValidationError("Keep at least one employee")
            return data

        meta = type("Meta", (), {"model": self.model, "fields": []})
        return type("SectionForm", (forms.ModelForm,), {**fields, "Meta": meta, "clean": clean})

    def save_model(self, request, obj, form, change):
        plan = self.build(obj.data)[2]
        data, removed = obj.data, {}
        for block, item in plan:
            key = block["key"]
            if "cells" in block:
                b = SECTIONS[self.section][1].index(block)
                for k, name in enumerate(item):
                    if form.cleaned_data.get(f"del{b}c{k}"):
                        form.cleaned_data[name] = ""
                    if block["start"] is None:
                        data[key] = form.cleaned_data[name]
                    else:
                        data[key][block["start"] + k] = form.cleaned_data[name]
                continue
            i, line = item
            values = [form.cleaned_data.get(n) for n in line]
            rows = data.setdefault(key, [])
            delete = form.cleaned_data.get(f"del{SECTIONS[self.section][1].index(block)}x{i}")
            if delete and block["columns"] is TASK:
                rows[i][3] = "Deleted"  # kept as a marker so the other T-numbers do not shift
                continue
            if delete or all(v in (None, "") for v in values):
                if i is not None:
                    removed.setdefault(key, []).append(i)
                continue
            for k, spec in enumerate(block["columns"]):
                if isinstance(spec, tuple) and spec[1] is float:
                    # the website stores these as text; ratings keep one decimal
                    if i is not None and float(rows[i][k]) == values[k]:
                        values[k] = rows[i][k]  # unchanged: keep it as written
                        continue
                    values[k] = f"{values[k]:.1f}" if values[k] <= 5 else f"{values[k]:g}"
            if i is None:
                rows.append(values)
            else:
                rows[i] = values + rows[i][len(values):]
        for key, indexes in removed.items():
            data[key] = [r for i, r in enumerate(data[key]) if i not in indexes]
        obj.save()

for title, model in SECTION_MODELS.items():
    if title in SECTIONS:
        admin.site.register(model, type("Admin", (SectionAdmin,), {"section": title}))

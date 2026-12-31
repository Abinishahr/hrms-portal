from django.db import models
_busy = False
WATCHED = {"tasks", "clients", "vendors", "collab", "content"}

class Task(models.Model):
    """Master Task Tracker: one row per task, like the table on the website."""
    position = models.PositiveIntegerField(unique=True)   # T-number as a plain number
    task_id = models.CharField(max_length=10, unique=True)  # T000, T001 ...
    category = models.CharField(max_length=100)
    project_client = models.CharField(max_length=255)
    work = models.TextField()
    status = models.CharField(max_length=30)
    priority = models.CharField(max_length=10)
    assigned = models.CharField(max_length=100, blank=True)
    due_date = models.CharField(max_length=60, blank=True)
    link = models.CharField(max_length=40, blank=True)  # ties a task to a client, vendor, etc.

    class Meta:
        ordering = ["position"]

    FIELDS = ["category", "project_client", "work", "status", "priority", "assigned", "due_date", "link"]

    def as_row(self):
        return [getattr(self, f) for f in self.FIELDS]

def write_tasks(rows):
    """Make the api_task table match the list of rows (the tracker keeps its order)."""
    existing = list(Task.objects.all())
    new, changed = [], []
    for i, row in enumerate(rows):
        values = dict(zip(Task.FIELDS, [str(v) for v in (list(row) + [""] * 8)[:8]]))
        if i < len(existing):
            task = existing[i]
            if task.as_row() != [values[f] for f in Task.FIELDS]:
                for f, v in values.items():
                    setattr(task, f, v)
                changed.append(task)
        else:
            new.append(Task(position=i, task_id=f"T{i:03}", **values))
    Task.objects.bulk_create(new)
    Task.objects.bulk_update(changed, Task.FIELDS)
    Task.objects.filter(position__gte=len(rows)).delete()

class Page(models.Model):
    key = models.SlugField(unique=True)
    data = models.JSONField()

    @classmethod
    def from_db(cls, db, field_names, values):
        page = super().from_db(db, field_names, values)
        if page.key == "tasks" and "data" in field_names:
            page.data = {"rows": [t.as_row() for t in Task.objects.all()]}
        return page

    def _store(self, *args, **kwargs):
        if self.key != "tasks":
            return super().save(*args, **kwargs)
        write_tasks(self.data.get("rows", []))  # tasks live in the api_task table
        rows, self.data = self.data, {"stored_in": "api_task"}
        try:
            super().save(*args, **kwargs)
        finally:
            self.data = rows

    def save(self, *args, **kwargs):
        global _busy
        self._store(*args, **kwargs)
        if _busy or self.key not in WATCHED:
            return
        _busy = True
        try:
            from .sync import sync
            if sync(self):
                self._store(update_fields=["data"])
        finally:
            _busy = False

# One admin menu entry per website section
SECTIONS = ["Overview Dashboard", "Employee Directory", "Employee Performance Management", "Master Task Tracker",
            "Recruitment Management", "Client Management", "Event Calendar", "Content Scheduling", "Vendors Management",
            "Finance and Payments", "Operations Management", "Process Workflows", "Reports and Analytics", "Settings", "Profile", "Collaboration"]
HIDDEN = {"Operations Management", "Process Workflows", "Recruitment Management"}  # removed from the portal
SECTION_MODELS = {}
for number, title in enumerate(SECTIONS, 1):
    shown = [t for t in SECTIONS if t not in HIDDEN].index(title) + 1 if title not in HIDDEN else 0
    meta = type("Meta", (), {"proxy": True, "verbose_name": title, "verbose_name_plural": f"{shown:02}. {title}"})
    name = "Section" + str(number)
    SECTION_MODELS[title] = globals()[name] = type(name, (Page,), {"Meta": meta, "__module__": __name__})

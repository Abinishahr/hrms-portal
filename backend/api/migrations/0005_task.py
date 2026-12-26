from django.db import migrations, models

def move_tasks(apps, schema_editor):
    Page, Task = apps.get_model("api", "Page"), apps.get_model("api", "Task")
    page = Page.objects.filter(key="tasks").first()
    rows = page.data.get("rows") if page else None
    if not rows:
        return
    fields = ["category", "project_client", "work", "status", "priority", "assigned", "due_date", "link"]
    Task.objects.bulk_create([Task(position=i, task_id=f"T{i:03}", **dict(zip(fields, [str(v) for v in (list(r) + [""] * 8)[:8]])))
                              for i, r in enumerate(rows)])
    page.data = {"stored_in": "api_task"}
    page.save()

class Migration(migrations.Migration):
    dependencies = [("api", "0004_alter_section11_options_alter_section12_options_and_more")]
    operations = [
        migrations.CreateModel("Task", [
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("position", models.PositiveIntegerField(unique=True)),
            ("task_id", models.CharField(max_length=10, unique=True)),
            ("category", models.CharField(max_length=100)),
            ("project_client", models.CharField(max_length=255)),
            ("work", models.TextField()),
            ("status", models.CharField(max_length=30)),
            ("priority", models.CharField(max_length=10)),
            ("assigned", models.CharField(blank=True, max_length=100)),
            ("due_date", models.CharField(blank=True, max_length=60)),
            ("link", models.CharField(blank=True, max_length=40)),
        ], options={"ordering": ["position"]}),
        migrations.RunPython(move_tasks, migrations.RunPython.noop),
    ]

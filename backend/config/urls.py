from django.conf import settings
from django.contrib import admin
from api.auth import login
from django.urls import path, re_path
from django.views.static import serve
from api.views import page, save_employee, save_task, save_client, add_entry, delete_record

urlpatterns = [path("api/delete/", delete_record), path("admin/", admin.site.urls), path("api/login/", login), path("api/pages/<slug:key>/", page), path("api/employees/", save_employee), path("api/tasks/", save_task), path("api/clients/", save_client), path("api/add/<slug:key>/", add_entry)]
if settings.LOCAL:
    root = settings.BASE_DIR.parent / "frontend"
    urlpatterns += [path("", serve, {"path": "index.html", "document_root": root}),
                    re_path(r"^(?P<path>[\w-]+\.(?:js|css|jpg|png|svg|ico))$", serve, {"document_root": root})]

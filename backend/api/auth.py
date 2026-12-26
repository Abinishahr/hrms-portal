import json
from functools import wraps
from django.contrib.auth import authenticate, get_user_model
from django.core import signing
from django.core.cache import cache
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST

def token_user(request):
    try:
        data = signing.loads(request.headers.get("Authorization", "").removeprefix("Bearer "), salt="login", max_age=43200)
        user = get_user_model().objects.get(pk=data["id"], is_active=True)
        return user if data["hash"] == user.get_session_auth_hash() else None
    except (signing.BadSignature, KeyError, get_user_model().DoesNotExist):
        return None

def token_required(view):
    @wraps(view)
    def wrapper(request, *args, **kwargs):
        if not token_user(request):
            return JsonResponse({"error": "Please sign in"}, status=401)
        return view(request, *args, **kwargs)
    return csrf_exempt(wrapper)

@csrf_exempt
@require_POST
def login(request):
    try:
        body = json.loads(request.body)
        name, password = str(body["username"]), str(body["password"])
    except (ValueError, KeyError, TypeError):
        return JsonResponse({"error": "Enter your username and password"}, status=400)
    key = "fail:" + name.lower().replace(" ", "")[:100]
    if cache.get(key, 0) >= 5:
        return JsonResponse({"error": "Too many attempts. Try again in 5 minutes."}, status=429)
    user = authenticate(request, username=name, password=password)
    if not user:
        cache.set(key, cache.get(key, 0) + 1, 300)
        return JsonResponse({"error": "Wrong username or password"}, status=400)
    cache.delete(key)
    token = signing.dumps({"id": user.pk, "hash": user.get_session_auth_hash()}, salt="login")
    return JsonResponse({"token": token})

1. Neon: create a project, copy the connection string.
2. Push this folder to GitHub.
3. Render: New > Blueprint > pick the repo. Set DATABASE_URL (Neon string) and FRONTEND_URL (your Netlify URL, no trailing slash; fill in after step 4 and redeploy).
4. Put your Render URL in frontend/config.js, push, then import the repo in Netlify.

Local: cd backend, pip install -r requirements.txt, python manage.py migrate, python manage.py seed, python manage.py runserver.
Set API_URL to http://127.0.0.1:8000, FRONTEND_URL to http://localhost:5500, and run `python -m http.server 5500` in frontend.
Data lives in the "Page" table; edit seed.py to change it (seed never overwrites existing rows).

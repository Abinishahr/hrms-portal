// Sign-in screen; adds the login token to every API request
const plainFetch = window.fetch.bind(window);

function showLogin() {
  if (document.getElementById("login")) return;
  document.body.insertAdjacentHTML("beforeend", `<div id="login" style="position:fixed;inset:0;z-index:20;background:#252b3b;display:grid;place-items:center">
    <form class="card" style="width:min(340px,92vw)"><img src="logo.jpg" alt="EK Aravindhan Group of Companies"><small>Sign in to the Management Portal</small>
    <label class="field">Username<input name="username" autocomplete="username" required></label>
    <label class="field">Password<input name="password" type="password" autocomplete="current-password" required></label>
    <p class="error"></p><button class="dark" style="width:100%">Sign in</button></form></div>`);
  const form = document.querySelector("#login form");
  form.onsubmit = async e => {
    e.preventDefault();
    const error = form.querySelector(".error");
    error.textContent = "Signing in…";
    try {
      const r = await plainFetch(`${API_URL}/api/login/`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      localStorage.setItem("token", data.token);
      location.reload();
    } catch (err) {
      error.textContent = err.message;
    }
  };
}

window.fetch = async (url, options = {}) => {
  const r = await plainFetch(url, { ...options, headers: { ...options.headers, Authorization: `Bearer ${localStorage.getItem("token")}` } });
  if (r.status === 401) showLogin();
  return r;
};

const me = document.querySelector(".me");
me.insertAdjacentHTML("beforeend", '<button id="logout" style="margin-left:auto;background:#3a4152;border-color:#525a6e;color:#fff">Log out</button>');
document.getElementById("logout").onclick = () => {
  if (confirm("Log out?")) { localStorage.removeItem("token"); location.reload(); }
};
if (!localStorage.getItem("token")) showLogin();

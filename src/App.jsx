import { useEffect, useMemo, useState } from "react";

// Single-file React app: Login + Register + Todo with inline CSS injection at bottom
// Endpoints expected:
//  POST /register  -> { username, email, password }
//  POST /login     -> { email, password }  -> { token }
//  GET  /get_all_amallar (protected)
//  POST /add_amal (protected)           -> { title }
//  PUT  /update_amal/:id (protected)    -> { title }
//  DELETE /delete_amal/:id (protected)

export default function App() {
  const API = "http://localhost:4001";

  const [page, setPage] = useState("login"); // login | register | todos
  const [token, setToken] = useState(localStorage.getItem("token") || "");

  // Auth form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");

  // Todo state
  const [info, setInfo] = useState([]); // [{id, title, done?}]
  const [title, setTitle] = useState("");
  const [editId, setEditId] = useState(null);

  // Load todos when token exists
  useEffect(() => {
    if (!token) return;
    fetch(`${API}/get_all_amallar`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        // ensure every item has a done field (fallback false)
        const normalized = (Array.isArray(data) ? data : []).map((it) => ({
          ...it,
          done: typeof it.done === "boolean" ? it.done : false,
        }));
        setInfo(normalized);
        setPage("todos");
      })
      .catch((err) => console.error(err.message));
  }, [token]);

  // --- Auth logic ---
  function registerUser(e) {
    e.preventDefault();
    fetch(`${API}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email, password }),
    })
      .then((res) => res.json())
      .then((data) => {
        alert(data.message || "Registered");
        if (String(data.message).toLowerCase().includes("registered")) {
          setPage("login");
        }
      })
      .catch((e) => alert(e.message));
  }

  function loginUser(e) {
    e.preventDefault();
    fetch(`${API}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.token) {
          localStorage.setItem("token", data.token);
          setToken(data.token);
          setEmail("");
          setPassword("");
          setPage("todos");
        } else {
          alert(data.message || "Login failed");
        }
      })
      .catch((e) => alert(e.message));
  }

  function logout() {
    localStorage.removeItem("token");
    setToken("");
    setInfo([]);
    setPage("login");
  }

  // --- Todo logic ---
  function refreshTodos() {
    if (!token) return;
    fetch(`${API}/get_all_amallar`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        const normalized = (Array.isArray(data) ? data : []).map((it) => ({
          ...it,
          done: typeof it.done === "boolean" ? it.done : false,
        }));
        setInfo(normalized);
      });
  }

  function addData(e) {
    e.preventDefault();
    if (!title.trim()) return;

    const url = editId ? `${API}/update_amal/${editId}` : `${API}/add_amal`;
    fetch(url, {
      method: editId ? "PUT" : "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({ title }),
    })
      .then((res) => res.json())
      .then((data) => {
        // optimistic update in UI
        if (!editId) {
          setInfo((prev) => [
            ...prev,
            { id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(), title, done: false },
          ]);
        } else {
          setInfo((prev) => prev.map((it) => (it.id === editId ? { ...it, title } : it)));
        }
        setTitle("");
        setEditId(null);
        // then re-sync with server
        refreshTodos();
        alert(data.message || (editId ? "Updated" : "Added"));
      })
      .catch((e) => alert(e.message));
  }

  function updateItem(item) {
    setTitle(item.title);
    setEditId(item.id);
  }

  function deleteData(id) {
    fetch(`${API}/delete_amal/${id}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        setInfo((prev) => prev.filter((it) => it.id !== id));
        alert(data.message || "Deleted");
      })
      .catch((e) => alert(e.message));
  }

  // Toggle done is UI-only unless your backend supports "done" field
  function toggleDone(id) {
    setInfo((prev) => prev.map((it) => (it.id === id ? { ...it, done: !it.done } : it)));
  }

  // Remove all checked in one click (same row with stats + progress)
  function removeChecked() {
    setInfo((prev) => prev.filter((it) => !it.done));
  }

  const total = info.length;
  const completed = useMemo(() => info.filter((it) => it.done).length, [info]);
  const percent = total ? Math.round((completed / total) * 100) : 0;

  if (!token && page !== "register") {
    return (
      <AuthLayout>
        <Card>
          <h2 className="title">Kirish</h2>
          <form onSubmit={loginUser} className="form">
            <Input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input placeholder="Parol" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <Button type="submit">Login</Button>
            <p className="muted">
              Akkount yo‘qmi? <a onClick={() => setPage("register")}>Ro‘yxatdan o‘tish</a>
            </p>
          </form>
        </Card>
      </AuthLayout>
    );
  }

  if (!token && page === "register") {
    return (
      <AuthLayout>
        <Card>
          <h2 className="title">Ro‘yxatdan o‘tish</h2>
          <form onSubmit={registerUser} className="form">
            <Input placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
            <Input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input placeholder="Parol" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <Button type="submit">Register</Button>
            <p className="muted">
              Allaqachon akkount bormi? <a onClick={() => setPage("login")}>Login</a>
            </p>
          </form>
        </Card>
      </AuthLayout>
    );
  }

  // --- Todos page ---
  return (
    <MainLayout>
      <Header>
        <h1 className="appTitle">TodoList</h1>
        <div className="headerRight">
          <Button variant="ghost" onClick={refreshTodos} title="Qayta yuklash">
            ↻
          </Button>
          <Button variant="danger" onClick={logout}>Chiqish</Button>
        </div>
      </Header>

      <Card>
        <form className="todoForm" onSubmit={addData}>
          <Input
            placeholder="Nima qilish kerak?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Button type="submit">{editId ? "Yangilash" : "+ Qo‘shish"}</Button>
        </form>

        <ul className="list">
          {info.map((item) => (
            <li key={item.id} className={`item ${item.done ? "done" : ""}`}>
              <label className="left">
                <input type="checkbox" checked={item.done} onChange={() => toggleDone(item.id)} />
                <span className="titleText">{item.title}</span>
              </label>
              <div className="actions">
                <Button size="sm" variant="ghost" onClick={() => updateItem(item)}>✏️</Button>
                <Button size="sm" variant="ghost" onClick={() => deleteData(item.id)}>❌</Button>
              </div>
            </li>
          ))}
        </ul>

        {/* Bottom toolbar: stats (left) + progress (center) + remove checked (right) in ONE ROW */}
        <div className="toolbar">
          <div className="stats">{total}/{completed}</div>
          <div className="progress">
            <div className="bar">
              <div className="fill" style={{ width: `${percent}%` }} />
            </div>
            <div className="percent">{percent}%</div>
          </div>
          <div className="tools">
            <Button variant="warning" onClick={removeChecked}>Remove checked</Button>
          </div>
        </div>
      </Card>

      {/* Inline CSS injection */}
      <Style />
    </MainLayout>
  );
}

// --- Small UI primitives ---
function MainLayout({ children }) {
  return <div className="layout">{children}</div>;
}
function AuthLayout({ children }) {
  return <div className="authLayout">{children}<Style /></div>;
}
function Header({ children }) {
  return <div className="header">{children}</div>;
}
function Card({ children }) {
  return <div className="card">{children}</div>;
}
function Input(props) {
  return <input className="input" {...props} />;
}
function Button({ variant = "primary", size = "md", ...props }) {
  const className = ["btn", `btn-${variant}`, `btn-${size}`, props.className || ""].join(" ");
  return <button {...props} className={className} />;
}

// --- CSS (injected once) ---
function Style() {
  useEffect(() => {
    if (document.getElementById("embedded-style")) return;
    const css = `
:root{
  --bg:#0f172a;           /* slate-900 */
  --panel:#111827;        /* gray-900 */
  --muted:#94a3b8;        /* slate-400 */
  --text:#e5e7eb;         /* gray-200 */
  --accent:#22c55e;       /* green-500 */
  --accent-2:#16a34a;     /* green-600 */
  --danger:#ef4444;       /* red-500 */
  --warning:#f59e0b;      /* amber-500 */
  --shadow:0 10px 30px rgba(0,0,0,.35);
  --radius:16px;
}
*{box-sizing:border-box}
body{margin:0;background:linear-gradient(180deg,#0b1023,#0f172a);color:var(--text);font-family:Inter,ui-sans-serif,system-ui,Segoe UI,Roboto,Helvetica,Arial}

.layout{max-width:760px;margin:40px auto;padding:0 16px}
.authLayout{min-height:100dvh;display:grid;place-items:center;padding:24px}
.header{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px}
.appTitle{font-size:28px;margin:0;font-weight:800;letter-spacing:.3px}
.headerRight{display:flex;gap:8px}

.card{background:rgba(17,24,39,.75);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.06);box-shadow:var(--shadow);border-radius:var(--radius);padding:20px}

.title{margin:0 0 12px 0;font-size:22px;font-weight:700}
.form{display:flex;flex-direction:column;gap:10px}
.input{width:100%;padding:12px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.08);background:#0b1224;color:var(--text);outline:none}
.input::placeholder{color:#6b7280}

.todoForm{display:flex;gap:10px;margin-bottom:16px}

.list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.item{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border:1px solid rgba(255,255,255,.06);border-radius:12px;background:rgba(11,18,36,.7)}
.item.done{opacity:.85}
.item .left{display:flex;align-items:center;gap:10px}
.item .titleText{font-weight:500}
.item.done .titleText{text-decoration:line-through;color:var(--muted)}
.item input[type="checkbox"]{width:18px;height:18px}
.actions{display:flex;gap:6px}

/* Bottom toolbar in ONE ROW */
.toolbar{margin-top:16px;display:grid;grid-template-columns:100px 1fr auto;gap:12px;align-items:center}
.stats{font-weight:700;background:#0b1224;border:1px solid rgba(255,255,255,.06);padding:8px 12px;border-radius:12px;text-align:center}
.progress{display:flex;gap:10px;align-items:center}
.bar{position:relative;flex:1;height:12px;background:#0b1224;border:1px solid rgba(255,255,255,.06);border-radius:999px;overflow:hidden}
.fill{position:absolute;left:0;top:0;height:100%;background:linear-gradient(90deg,var(--accent),var(--accent-2));transition:width .25s ease;border-radius:999px}
.percent{font-variant-numeric:tabular-nums;min-width:42px;text-align:right;color:var(--muted)}
.tools{display:flex;justify-content:flex-end}

/* Buttons */
.btn{border:none;border-radius:12px;padding:10px 14px;font-weight:700;cursor:pointer;color:#0b1023;transition:transform .05s ease,opacity .2s;box-shadow:inset 0 -2px rgba(0,0,0,.25)}
.btn:active{transform:translateY(1px)}
.btn-md{font-size:14px}
.btn-sm{font-size:12px;padding:8px 10px;border-radius:10px}
.btn-primary{background:linear-gradient(180deg,#4ade80,#22c55e)}
.btn-ghost{background:rgba(255,255,255,.08);color:var(--text)}
.btn-danger{background:linear-gradient(180deg,#fb7185,#ef4444);color:white}
.btn-warning{background:linear-gradient(180deg,#fbbf24,#f59e0b)}
.btn:hover{opacity:.95}

/* Links */
.muted{color:var(--muted);font-size:14px}
.muted a{color:#93c5fd;cursor:pointer}
.muted a:hover{text-decoration:underline}
`;
    const style = document.createElement("style");
    style.id = "embedded-style";
    style.innerHTML = css;
    document.head.appendChild(style);
  }, []);
  return null;
}

import { useEffect, useMemo, useState } from "react";

export default function App() {
  const API = "https://fizik.onrender.com"; // Render backend URL

  const [page, setPage] = useState("login"); // login | register | todos
  const [token, setToken] = useState(localStorage.getItem("token") || "");

  // Auth form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");

  // Todo state
  const [info, setInfo] = useState([]);
  const [title, setTitle] = useState("");
  const [editId, setEditId] = useState(null);

  // Load todos when token exists
  useEffect(() => {
    if (!token) return;
    fetch(`${API}/get_all_amallar`, {
      method: "GET",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    })
      .then((res) => res.json())
      .then((data) => {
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
        if (String(data.message).toLowerCase().includes("registered")) setPage("login");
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
          setEmail(""); setPassword("");
          setPage("todos");
        } else alert(data.message || "Login failed");
      })
      .catch((e) => alert(e.message));
  }

  function logout() {
    localStorage.removeItem("token");
    setToken(""); setInfo([]); setPage("login");
  }

  // --- Todo logic ---
  function refreshTodos() {
    if (!token) return;
    fetch(`${API}/get_all_amallar`, {
      method: "GET",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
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
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ title }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (!editId) setInfo((prev) => [...prev, { id: Date.now().toString(), title, done: false }]);
        else setInfo((prev) => prev.map((it) => (it.id === editId ? { ...it, title } : it)));
        setTitle(""); setEditId(null);
        refreshTodos();
        alert(data.message || (editId ? "Updated" : "Added"));
      })
      .catch((e) => alert(e.message));
  }

  function updateItem(item) { setTitle(item.title); setEditId(item.id); }
  function deleteData(id) {
    fetch(`${API}/delete_amal/${id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    })
      .then((res) => res.json())
      .then((data) => { setInfo((prev) => prev.filter((it) => it.id !== id)); alert(data.message || "Deleted"); })
      .catch((e) => alert(e.message));
  }
  function toggleDone(id) { setInfo((prev) => prev.map((it) => (it.id === id ? { ...it, done: !it.done } : it))); }
  function removeChecked() { setInfo((prev) => prev.filter((it) => !it.done)); }

  const total = info.length;
  const completed = useMemo(() => info.filter((it) => it.done).length, [info]);
  const percent = total ? Math.round((completed / total) * 100) : 0;

  if (!token && page !== "register") return (
    <AuthLayout>
      <Card>
        <h2>Kirish</h2>
        <form onSubmit={loginUser}>
          <Input placeholder="Email" value={email} onChange={(e)=>setEmail(e.target.value)} />
          <Input type="password" placeholder="Parol" value={password} onChange={(e)=>setPassword(e.target.value)} />
          <Button type="submit">Login</Button>
          <p>Akkount yo‘qmi? <a onClick={()=>setPage("register")}>Ro‘yxatdan o‘tish</a></p>
        </form>
      </Card>
    </AuthLayout>
  );

  if (!token && page === "register") return (
    <AuthLayout>
      <Card>
        <h2>Ro‘yxatdan o‘tish</h2>
        <form onSubmit={registerUser}>
          <Input placeholder="Username" value={username} onChange={(e)=>setUsername(e.target.value)} />
          <Input placeholder="Email" value={email} onChange={(e)=>setEmail(e.target.value)} />
          <Input type="password" placeholder="Parol" value={password} onChange={(e)=>setPassword(e.target.value)} />
          <Button type="submit">Register</Button>
          <p>Allaqachon akkount bormi? <a onClick={()=>setPage("login")}>Login</a></p>
        </form>
      </Card>
    </AuthLayout>
  );

  // Todos page
  return (
    <MainLayout>
      <Header>
        <h1>TodoList</h1>
        <div>
          <Button onClick={refreshTodos}>↻</Button>
          <Button onClick={logout}>Chiqish</Button>
        </div>
      </Header>
      <Card>
        <form onSubmit={addData}>
          <Input placeholder="Nima qilish kerak?" value={title} onChange={(e)=>setTitle(e.target.value)} />
          <Button type="submit">{editId ? "Yangilash" : "+ Qo‘shish"}</Button>
        </form>
        <ul>
          {info.map(item => (
            <li key={item.id} className={item.done ? "done" : ""}>
              <label>
                <input type="checkbox" checked={item.done} onChange={()=>toggleDone(item.id)} />
                {item.title}
              </label>
              <Button onClick={()=>updateItem(item)}>✏️</Button>
              <Button onClick={()=>deleteData(item.id)}>❌</Button>
            </li>
          ))}
        </ul>
        <div>
          {completed}/{total} - {percent}%
          <Button onClick={removeChecked}>Remove checked</Button>
        </div>
      </Card>
    </MainLayout>
  );
}

// --- Simple UI components ---
const MainLayout = ({children}) => <div>{children}</div>;
const AuthLayout = ({children}) => <div>{children}</div>;
const Card = ({children}) => <div>{children}</div>;
const Input = props => <input {...props} />;
const Button = props => <button {...props} />;
const Header = ({children}) => <div>{children}</div>;

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api.js";

export default function HostDashboard() {
  const [title, setTitle] = useState("");
  const [password, setPassword] = useState("");
  const [meetings, setMeetings] = useState([]);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!localStorage.getItem("hostToken")) {
      navigate("/host/login");
      return;
    }
    loadMeetings();
  }, []);

  const loadMeetings = async () => {
    try {
      const { data } = await api.get("/api/meetings/mine");
      setMeetings(data);
    } catch (err) {
      setError("Could not load meetings");
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/api/meetings", { title, password });
      setTitle("");
      setPassword("");
      loadMeetings();
    } catch (err) {
      setError(err.response?.data?.error || "Could not create meeting");
    }
  };

  return (
    <main className="page">
      <div className="form-layout">
        <section>
          <span className="eyebrow">Host dashboard</span>
          <h1 className="hero-title" style={{ fontSize: "clamp(2.8rem, 5vw, 4.6rem)", maxWidth: "12ch" }}>
            Manage meetings with a clean command center.
          </h1>
          <p className="hero-copy">
            Create new rooms, keep an eye on active meetings, and jump into any room instantly.
          </p>
        </section>

        <section className="form-card">
          <h2 className="form-title">Create meeting</h2>
          <p className="form-subtitle">Generate a protected room for your next session.</p>
          <form onSubmit={handleCreate} className="field-grid">
            <input className="input" placeholder="Meeting title" value={title} onChange={(e) => setTitle(e.target.value)} />
            <input className="input" placeholder="Meeting password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button type="submit" className="btn btn-primary">Create meeting</button>
          </form>
          {error && <div className="error-banner">{error}</div>}
        </section>
      </div>

      <section style={{ marginTop: "28px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: "12px", flexWrap: "wrap" }}>
          <div>
            <h2 className="section-title">Your meetings</h2>
            <p className="section-subtitle">Open a room, review the code, or track whether it is active.</p>
          </div>
          <span className="badge badge-muted">{meetings.length} total</span>
        </div>

        <div className="meeting-list">
          {meetings.map((m) => (
            <article className="meeting-card" key={m._id}>
              <div className="stack">
                <strong style={{ fontSize: "1.05rem" }}>{m.title}</strong>
                <div className="meeting-meta">
                  <span>Code: <code>{m.code}</code></span>
                  <span className={m.isActive ? "badge" : "badge badge-muted"}>{m.isActive ? "Active" : "Ended"}</span>
                </div>
              </div>
              <button
                className="btn btn-secondary"
                onClick={async () => {
                  try {
                    const { data } = await api.get(`/api/meetings/${m.code}/token`);
                    sessionStorage.setItem("roomUrl", data.roomUrl);
                    sessionStorage.setItem("displayName", "Host");
                    sessionStorage.setItem("roomRole", "host");
                    sessionStorage.setItem("jitsiJwt", data.jitsiJwt || "");
                    navigate(`/room/${m.code}`);
                  } catch (err) {
                    setError(err.response?.data?.error || "Could not open room");
                  }
                }}
              >
                Enter room
              </button>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api.js";
import { Link } from "react-router-dom";

export default function JoinMeeting() {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleJoin = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const { data } = await api.post(`/api/meetings/${code}/join`, { name, password });
      // Stash what the Room page needs to connect (avoids re-prompting password)
      sessionStorage.setItem("roomUrl", data.roomUrl);
      sessionStorage.setItem("displayName", data.displayName);
      sessionStorage.setItem("roomRole", "guest");
      sessionStorage.setItem("jitsiJwt", data.jitsiJwt || "");
      navigate(`/room/${code}`);
    } catch (err) {
      setError(err.response?.data?.error || "Could not join meeting");
    }
  };

  return (
    <main className="page">
      <div className="form-layout">
        <section>
          <span className="eyebrow">Guest entry</span>
          <h1 className="hero-title" style={{ fontSize: "clamp(2.8rem, 5vw, 4.6rem)", maxWidth: "12ch" }}>
            Join a room without the friction.
          </h1>
          <p className="hero-copy">
            Enter the meeting code, your name, and the meeting password to step into the room instantly.
          </p>
        </section>

        <section className="form-card">
          <h2 className="form-title">Join a meeting</h2>
          <p className="form-subtitle">No account required for participants.</p>
          <form onSubmit={handleJoin} className="field-grid">
            <input className="input" placeholder="Meeting code" value={code} onChange={(e) => setCode(e.target.value)} required />
            <input className="input" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} required />
            <input className="input" placeholder="Meeting password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button type="submit" className="btn btn-primary">Enter room</button>
          </form>
          <div className="form-actions">
            <Link to="/host/signup" className="btn btn-secondary">Host a meeting</Link>
            <Link to="/host/login" className="btn btn-ghost">Host login</Link>
          </div>
          {error && <div className="error-banner">{error}</div>}
        </section>
      </div>
    </main>
  );
}

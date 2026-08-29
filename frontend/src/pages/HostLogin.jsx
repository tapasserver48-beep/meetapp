import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api.js";
import { Link } from "react-router-dom";

export default function HostLogin() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const { data } = await api.post("/api/auth/login", form);
      localStorage.setItem("hostToken", data.token);
      navigate("/host/dashboard");
    } catch (err) {
      setError(err.response?.data?.error || "Login failed");
    }
  };

  return (
    <main className="page">
      <div className="form-layout">
        <section>
          <span className="eyebrow">Welcome back</span>
          <h1 className="hero-title" style={{ fontSize: "clamp(2.8rem, 5vw, 4.6rem)", maxWidth: "12ch" }}>
            Sign in to your host workspace.
          </h1>
          <p className="hero-copy">
            Continue managing meetings, reviewing codes, and launching rooms from a polished dashboard.
          </p>
        </section>

        <section className="form-card">
          <h2 className="form-title">Host login</h2>
          <p className="form-subtitle">Use the email and password you created during signup.</p>
          <form onSubmit={handleSubmit} className="field-grid">
            <input className="input" name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} required />
            <input className="input" name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} required />
            <button type="submit" className="btn btn-primary">Log in</button>
          </form>
          <div className="form-actions">
            <Link to="/host/signup" className="btn btn-secondary">Create an account</Link>
            <Link to="/join" className="btn btn-ghost">Join a meeting</Link>
          </div>
          {error && <div className="error-banner">{error}</div>}
        </section>
      </div>
    </main>
  );
}

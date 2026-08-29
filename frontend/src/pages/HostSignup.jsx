import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api.js";
import { Link } from "react-router-dom";

export default function HostSignup() {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const { data } = await api.post("/api/auth/signup", form);
      localStorage.setItem("hostToken", data.token);
      navigate("/host/dashboard");
    } catch (err) {
      setError(err.response?.data?.error || "Signup failed");
    }
  };

  return (
    <main className="page">
      <div className="form-layout">
        <section>
          <span className="eyebrow">Host onboarding</span>
          <h1 className="hero-title" style={{ fontSize: "clamp(2.8rem, 5vw, 4.6rem)", maxWidth: "12ch" }}>
            Create your host account in minutes.
          </h1>
          <p className="hero-copy">
            Set up your workspace, create protected meetings, and invite participants with a clean shareable code.
          </p>
        </section>

        <section className="form-card">
          <h2 className="form-title">Host signup</h2>
          <p className="form-subtitle">Use your name, email, and a secure password to get started.</p>
          <form onSubmit={handleSubmit} className="field-grid">
            <input className="input" name="name" placeholder="Name" value={form.name} onChange={handleChange} required />
            <input className="input" name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} required />
            <input className="input" name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} required />
            <button type="submit" className="btn btn-primary">Create account</button>
          </form>
          <div className="form-actions">
            <Link to="/host/login" className="btn btn-secondary">I already have an account</Link>
            <Link to="/join" className="btn btn-ghost">Join a meeting</Link>
          </div>
          {error && <div className="error-banner">{error}</div>}
        </section>
      </div>
    </main>
  );
}

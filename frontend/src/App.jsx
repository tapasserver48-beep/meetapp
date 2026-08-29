import { Routes, Route, Link } from "react-router-dom";
import Home from "./pages/Home.jsx";
import HostSignup from "./pages/HostSignup.jsx";
import HostLogin from "./pages/HostLogin.jsx";
import HostDashboard from "./pages/HostDashboard.jsx";
import JoinMeeting from "./pages/JoinMeeting.jsx";
import Room from "./pages/Room.jsx";

export default function App() {
  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand">
            <span className="brand-mark" />
            <span>MeetApp</span>
          </Link>

          <nav className="nav-links" aria-label="Primary">
            <Link to="/join">Join</Link>
            <Link to="/host/signup">Host signup</Link>
            <Link to="/host/login">Host login</Link>
          </nav>

          <div className="nav-actions">
            <Link to="/join" className="btn btn-secondary">
              Join a meeting
            </Link>
            <Link to="/host/signup" className="btn btn-primary">
              Start hosting
            </Link>
          </div>
        </div>
      </header>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/host/signup" element={<HostSignup />} />
        <Route path="/host/login" element={<HostLogin />} />
        <Route path="/host/dashboard" element={<HostDashboard />} />
        <Route path="/join" element={<JoinMeeting />} />
        <Route path="/room/:code" element={<Room />} />
      </Routes>
    </div>
  );
}

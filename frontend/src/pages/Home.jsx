import { Link } from "react-router-dom";

const highlights = [
  {
    title: "Elegant hosting",
    text: "Create polished meetings with protected access, branded presence, and a flow that feels ready for clients.",
  },
  {
    title: "Fast join experience",
    text: "Participants enter with a code, name, and password. No account friction, no clutter, just the room.",
  },
  {
    title: "Live conversation",
    text: "Keep the session moving with a lightweight chat channel beside the video experience.",
  },
];

export default function Home() {
  return (
    <main className="landing">
      <div className="landing-inner">
        <div className="landing-grid">
          <section>
            <span className="eyebrow">Premium video meetings</span>
            <h1 className="hero-title">Run meetings that feel designed, not assembled.</h1>
            <p className="hero-copy">
              MeetApp gives hosts a clean, high-trust meeting flow and gives participants a simple way in.
              It is built to feel modern, calm, and sharp from the first click.
            </p>

            <div className="hero-actions">
              <Link to="/host/signup" className="btn btn-primary">
                Start hosting
              </Link>
              <Link to="/join" className="btn btn-secondary">
                Join with a code
              </Link>
            </div>

            <div className="trust-row">
              <span>No account for guests</span>
              <span>Protected meeting access</span>
              <span>Chat beside video</span>
            </div>
          </section>

          <aside className="hero-panel">
            <div className="mock-window">
              <div className="mock-header">
                <div className="dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
                <span>Live meeting preview</span>
              </div>

              <div className="preview-grid">
                <div className="video-card">
                  <div className="stack">
                    <span className="badge">Live session</span>
                    <strong style={{ fontSize: "1.45rem" }}>Focus mode</strong>
                    <span className="card-note">Studio-quality presence with room for the essentials only.</span>
                  </div>
                  <div className="video-stage" />
                  <div className="status-pill">Secure room active</div>
                </div>

                <div className="side-card">
                  <div className="metric">
                    <strong>03</strong>
                    <span>participants connected</span>
                  </div>
                  <div className="metric">
                    <strong>1 click</strong>
                    <span>from code to room</span>
                  </div>
                  <div className="metric">
                    <strong>Private</strong>
                    <span>host-controlled access</span>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      <section className="section">
        <div className="landing-inner">
          <div style={{ marginBottom: "18px" }}>
            <h2 className="section-title">Built for a premium first impression</h2>
            <p className="section-subtitle">
              The interface is intentionally minimal, visual, and fast to understand.
            </p>
          </div>

          <div className="section-grid">
            {highlights.map((item) => (
              <article className="feature-card" key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

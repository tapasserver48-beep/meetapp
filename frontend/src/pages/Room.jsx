import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { io } from "socket.io-client";
import api from "../api.js";

const JITSI_SCRIPT_SRC =
  import.meta.env.VITE_JITSI_SCRIPT_SRC ||
  "https://8x8.vc/vpaas-magic-cookie-11c76c868fa848dbbbc5d87bc6a43152/external_api.js";

function loadJitsiScript() {
  return new Promise((resolve, reject) => {
    if (window.JitsiMeetExternalAPI) return resolve();
    const script = document.createElement("script");
    script.src = JITSI_SCRIPT_SRC;
    script.async = true;
    script.onload = resolve;
    script.onerror = reject;
    document.body.appendChild(script);
  });
}

function getJitsiConfig(roomUrl) {
  const url = new URL(roomUrl);
  const parts = url.pathname.split("/").filter(Boolean);
  return {
    domain: url.hostname,
    roomName: parts.join("/"),
  };
}

function formatDuration(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

export default function Room() {
  const { code } = useParams();
  const navigate = useNavigate();
  const videoContainerRef = useRef(null);
  const jitsiApiRef = useRef(null);
  const socketRef = useRef(null);

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [roomStatus, setRoomStatus] = useState("connecting");
  const [actionMessage, setActionMessage] = useState("");
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [closing, setClosing] = useState(false);
  const [showEndedScreen, setShowEndedScreen] = useState(false);
  const [participantCount, setParticipantCount] = useState(0);
  const [micStatus, setMicStatus] = useState("unknown");
  const [cameraStatus, setCameraStatus] = useState("unknown");
  const [modalClosing, setModalClosing] = useState(false);
  const [joinedAt] = useState(Date.now());

  const displayName = sessionStorage.getItem("displayName") || "Guest";
  const roomUrl = sessionStorage.getItem("roomUrl");
  const jitsiJwt = sessionStorage.getItem("jitsiJwt") || "";
  const roomRole = sessionStorage.getItem("roomRole") || "guest";
  const isHost = roomRole === "host";

  const jitsiConfig = useMemo(() => {
    if (!roomUrl) return null;
    try {
      return getJitsiConfig(roomUrl);
    } catch {
      return null;
    }
  }, [roomUrl]);

  const leaveRoom = () => {
    setClosing(true);
    jitsiApiRef.current?.dispose();
    jitsiApiRef.current = null;
    socketRef.current?.disconnect();
    sessionStorage.removeItem("roomUrl");
    sessionStorage.removeItem("displayName");
    sessionStorage.removeItem("jitsiJwt");
    sessionStorage.removeItem("roomRole");
    setTimeout(() => navigate(isHost ? "/host/dashboard" : "/join"), 180);
  };

  useEffect(() => {
    let cancelled = false;

    if (jitsiConfig && videoContainerRef.current) {
      loadJitsiScript().then(() => {
        if (cancelled || jitsiApiRef.current) return;

        jitsiApiRef.current = new window.JitsiMeetExternalAPI(jitsiConfig.domain, {
          roomName: jitsiConfig.roomName,
          parentNode: videoContainerRef.current,
          userInfo: { displayName },
          jwt: jitsiJwt || undefined,
          width: "100%",
          height: "100%",
          configOverwrite: {
            prejoinPageEnabled: false,
            disableDeepLinking: true,
            toolbarButtons: ["microphone", "camera", "desktop", "chat", "hangup", "tileview", "settings"],
          },
        });

        jitsiApiRef.current.addListener("videoConferenceJoined", () => setRoomStatus("live"));
        jitsiApiRef.current.addListener("readyToClose", () => setRoomStatus("closing"));
        jitsiApiRef.current.addListener("participantJoined", () => {
          setParticipantCount((count) => count + 1);
          setActionMessage("A participant joined the room.");
        });
        jitsiApiRef.current.addListener("participantLeft", () => {
          setParticipantCount((count) => Math.max(0, count - 1));
        });
        jitsiApiRef.current.addListener("audioMuteStatusChanged", (event) => {
          setMicStatus(event.muted ? "muted" : "on");
        });
        jitsiApiRef.current.addListener("videoMuteStatusChanged", (event) => {
          setCameraStatus(event.muted ? "off" : "on");
        });
        jitsiApiRef.current.addListener("videoAvailabilityChanged", (event) => {
          setCameraStatus(event.available ? "on" : "off");
        });
      });
    }

    const socket = io(import.meta.env.VITE_API_URL || "http://localhost:5000");
    socketRef.current = socket;
    socket.emit("join-room", { roomCode: code, name: displayName });

    socket.on("chat-message", (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    socket.on("system-message", (message) => {
      setMessages((prev) => [...prev, { system: true, text: message }]);
    });

    socket.on("connect", () => setRoomStatus((prev) => (prev === "connecting" ? "connected" : prev)));
    socket.on("disconnect", () => setRoomStatus("offline"));

    return () => {
      cancelled = true;
      jitsiApiRef.current?.dispose();
      jitsiApiRef.current = null;
      socket.disconnect();
    };
  }, [code, jitsiConfig, displayName, jitsiJwt]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    socketRef.current.emit("chat-message", { roomCode: code, name: displayName, text });
    setText("");
  };

  const copyToClipboard = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value);
      setActionMessage(`${label} copied to clipboard.`);
    } catch {
      setActionMessage(`Could not copy ${label.toLowerCase()}.`);
    }
  };

  const endMeeting = async () => {
    try {
      await api.post(`/api/meetings/${code}/end`);
      setActionMessage("Meeting ended for everyone.");
      setShowLeaveModal(false);
      setShowEndedScreen(true);
      setTimeout(() => leaveRoom(), 1800);
    } catch (err) {
      setActionMessage(err.response?.data?.error || "Could not end meeting.");
    }
  };

  const openLeaveModal = () => {
    setShowLeaveModal(true);
    setModalClosing(false);
    setActionMessage("");
  };

  const summary = [
    { label: "Role", value: isHost ? "Host" : "Guest" },
    { label: "Status", value: roomStatus },
    { label: "Messages", value: String(messages.filter((m) => !m.system).length) },
    { label: "Time", value: formatDuration(Date.now() - joinedAt) },
  ];

  useEffect(() => {
    if (!showLeaveModal) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setModalClosing(true);
        setTimeout(() => setShowLeaveModal(false), 150);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showLeaveModal]);

  return (
    <main className={`page room-page ${closing ? "room-closing" : ""}`} style={{ paddingTop: "18px" }}>
      {showEndedScreen && (
        <div className="room-ended-screen">
          <div className="room-ended-card">
            <span className="eyebrow">{isHost ? "Meeting ended" : "Session closed"}</span>
            <h2>{isHost ? "The meeting has been ended." : "You have left the room."}</h2>
            <p className="card-note">
              {isHost
                ? "Everyone will be returned to their dashboard shortly."
                : "Returning you to the join page in a moment."}
            </p>
            <div className="room-summary-grid" style={{ marginTop: "18px" }}>
              {summary.map((item) => (
                <div className="room-summary-card" key={item.label}>
                  <span>{item.label}</span>
                  <strong>{item.value}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="room-shell">
        <section className="room-video-panel">
          <div className="room-glow" />

          <div className="room-topline">
            <div>
              <span className="eyebrow">Room {code}</span>
              <h1 className="room-title">{roomUrl ? "Live room ready" : "Room access needed"}</h1>
              <p className="card-note room-subtitle">
                {roomUrl
                  ? "Your session is open with a focused video stage and a live side channel."
                  : "Join the meeting first to load the secure room embed."}
              </p>
            </div>

            <div className="room-presence">
              <span className="badge">{displayName}</span>
              <span className={roomStatus === "live" ? "badge" : "badge badge-muted"}>
                {roomStatus === "live" ? "Live now" : roomStatus}
              </span>
            </div>
          </div>

            <div className="room-status-row">
              <span className="badge badge-muted">8x8 secure room</span>
              <span className="badge badge-muted">Chat enabled</span>
              <span className="badge badge-muted">Code {code}</span>
              <span className="badge badge-muted">People {participantCount}</span>
              <span className={micStatus === "on" ? "badge" : "badge badge-muted"}>Mic {micStatus}</span>
              <span className={cameraStatus === "on" ? "badge" : "badge badge-muted"}>Camera {cameraStatus}</span>
              {isHost && <span className="badge">Host controls active</span>}
            </div>

          {actionMessage && <div className="room-banner">{actionMessage}</div>}

          <div className="room-actions">
            <button className="btn btn-secondary" type="button" onClick={() => copyToClipboard(code, "Room code")}>
              Copy code
            </button>
            <button
              className="btn btn-secondary"
              type="button"
              onClick={() => copyToClipboard(roomUrl || "", "Room link")}
              disabled={!roomUrl}
              style={{ opacity: roomUrl ? 1 : 0.5 }}
            >
              Copy invite
            </button>
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => jitsiApiRef.current?.executeCommand("toggleChat")}
              disabled={!jitsiApiRef.current}
            >
              Toggle chat
            </button>
            {isHost ? (
              <button className="btn btn-primary" type="button" onClick={endMeeting}>
                End meeting
              </button>
            ) : (
              <button className="btn btn-primary" type="button" onClick={openLeaveModal}>
                Leave room
              </button>
            )}
          </div>

          <div className="room-video-frame" ref={videoContainerRef}>
            {!roomUrl && <div style={{ padding: "1.5rem", color: "var(--muted)" }}>No room URL found. Please join via the Join page first.</div>}
          </div>
        </section>

        <aside className="room-chat-panel">
          <div className="room-chat-header">
            <span className="eyebrow">Conversation</span>
            <h2>Live chat</h2>
            <p className="card-note">Keep notes, questions, and status updates beside the meeting.</p>
          </div>

          <div className="room-summary-grid">
            {summary.map((item) => (
              <div className="room-summary-card" key={item.label}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>

          <div className="room-message-list">
            {messages.length === 0 ? (
              <div className="room-empty-state">No messages yet. Start the conversation here.</div>
            ) : (
              messages.map((m, i) =>
                m.system ? (
                  <div key={i} className="room-system-message">
                    {m.text}
                  </div>
                ) : (
                  <div key={i} className="room-message-card">
                    <div className="room-message-meta">
                      <strong>{m.name}</strong>
                      <span>
                        {new Date(m.timestamp || Date.now()).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <div className="room-message-text">{m.text}</div>
                  </div>
                )
              )
            )}
          </div>

          <form onSubmit={sendMessage} className="room-composer">
            <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message..." />
            <button type="submit" className="btn btn-primary">
              Send
            </button>
          </form>
        </aside>
      </div>

      {showLeaveModal && (
        <div
          className={`room-modal-backdrop ${modalClosing ? "is-closing" : ""}`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setModalClosing(true);
              setTimeout(() => setShowLeaveModal(false), 150);
            }
          }}
        >
          <div className="room-modal">
            <span className="eyebrow">{isHost ? "End meeting" : "Leave room"}</span>
            <h3>{isHost ? "Close this session for everyone?" : "Leave the room now?"}</h3>
            <p className="card-note">
              {isHost
                ? "This will end the meeting and return everyone to the dashboard."
                : "This will close your local room session and return you to the join page."}
            </p>

            <div className="room-summary-grid" style={{ marginTop: "18px" }}>
              {summary.map((item) => (
                <div className="room-summary-card" key={item.label}>
                  <span>{item.label}</span>
                  <strong>{item.value}</strong>
                </div>
              ))}
            </div>

            <div className="room-modal-actions">
              <button
                className="btn btn-secondary"
                type="button"
                onClick={() => {
                  setModalClosing(true);
                  setTimeout(() => setShowLeaveModal(false), 150);
                }}
              >
                Stay in room
              </button>
              <button className="btn btn-primary" type="button" onClick={leaveRoom}>
                {isHost ? "End and exit" : "Leave room"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const http = require("http");
const mongoose = require("mongoose");
const { Server } = require("socket.io");

const authRoutes = require("./routes/authRoutes");
const meetingRoutes = require("./routes/meetingRoutes");

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || "*")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOptions =
  allowedOrigins.includes("*")
    ? { origin: "*" }
    : {
        origin(origin, callback) {
          if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
          return callback(new Error("Not allowed by CORS"));
        },
      };

app.use(cors(corsOptions));
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/meetings", meetingRoutes);

app.get("/health", (req, res) => res.json({ ok: true }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: corsOptions,
});

// --- Chat via Socket.io, scoped per meeting room ---
// Video/audio is handled by the 8x8 Jitsi embed on the frontend;
// this socket layer just handles text chat + presence, kept separate and simple.
io.on("connection", (socket) => {
  socket.on("join-room", ({ roomCode, name }) => {
    socket.join(roomCode);
    socket.data.name = name;
    socket.data.roomCode = roomCode;

    socket.to(roomCode).emit("system-message", `${name} joined the chat`);
  });

  socket.on("chat-message", ({ roomCode, name, text }) => {
    io.to(roomCode).emit("chat-message", {
      name,
      text,
      timestamp: new Date().toISOString(),
    });
  });

  socket.on("disconnect", () => {
    const { roomCode, name } = socket.data;
    if (roomCode && name) {
      socket.to(roomCode).emit("system-message", `${name} left the chat`);
    }
  });
});

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error("Missing MONGO_URI");
  process.exit(1);
}

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
    process.exit(1);
  });

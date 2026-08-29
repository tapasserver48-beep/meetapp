const express = require("express");
const bcrypt = require("bcryptjs");
const { nanoid } = require("nanoid");
const Meeting = require("../models/Meeting");
const { requireHost } = require("../middleware/auth");
const { createVideoRoom, createJitsiJwt, getRoomName } = require("../services/videoProvider");

const router = express.Router();

// POST /api/meetings  (host only) — create a new meeting
router.post("/", requireHost, async (req, res) => {
  try {
    const { title, password } = req.body;
    if (!password) return res.status(400).json({ error: "Meeting password is required" });

    const code = nanoid(8); // e.g. "aX93kLmQ" — shareable meeting ID
    const passwordHash = await bcrypt.hash(password, 10);

    // Create a room with the video provider (8x8 / JaaS)
    const roomUrl = await createVideoRoom(code);

    const meeting = await Meeting.create({
      hostId: req.hostId,
      code,
      title: title || "Untitled Meeting",
      passwordHash,
      roomUrl,
    });

    res.status(201).json({
      meetingId: meeting._id,
      code: meeting.code,
      title: meeting.title,
      roomUrl: meeting.roomUrl,
      jitsiJwt: createJitsiJwt({
        roomName: getRoomName(meeting.code),
        userName: "Host",
        userId: String(req.hostId),
        isModerator: true,
      }),
    });
  } catch (err) {
    res.status(500).json({ error: "Could not create meeting", details: err.message });
  }
});

// POST /api/meetings/:code/join  (public) — participant joins with name + password
router.post("/:code/join", async (req, res) => {
  try {
    const { code } = req.params;
    const { name, password } = req.body;

    if (!name || !password) {
      return res.status(400).json({ error: "name and password are required" });
    }

    const meeting = await Meeting.findOne({ code, isActive: true });
    if (!meeting) return res.status(404).json({ error: "Meeting not found or has ended" });

    const match = await bcrypt.compare(password, meeting.passwordHash);
    if (!match) return res.status(401).json({ error: "Incorrect meeting password" });

    // No account created for participants — just hand back what's needed to join the room.
    res.json({
      roomUrl: meeting.roomUrl,
      title: meeting.title,
      displayName: name,
      jitsiJwt: createJitsiJwt({
        roomName: getRoomName(meeting.code),
        userName: name,
        userId: name,
        isModerator: false,
      }),
    });
  } catch (err) {
    res.status(500).json({ error: "Could not join meeting", details: err.message });
  }
});

// POST /api/meetings/:code/end  (host only)
router.post("/:code/end", requireHost, async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ code: req.params.code, hostId: req.hostId });
    if (!meeting) return res.status(404).json({ error: "Meeting not found" });

    meeting.isActive = false;
    await meeting.save();

    res.json({ message: "Meeting ended" });
  } catch (err) {
    res.status(500).json({ error: "Could not end meeting", details: err.message });
  }
});

// GET /api/meetings/mine  (host only) — list meetings created by this host
router.get("/mine", requireHost, async (req, res) => {
  const meetings = await Meeting.find({ hostId: req.hostId }).sort({ createdAt: -1 });
  res.json(meetings);
});

router.get("/:code/token", requireHost, async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ code: req.params.code, hostId: req.hostId });
    if (!meeting) return res.status(404).json({ error: "Meeting not found" });

    res.json({
      roomUrl: meeting.roomUrl,
      jitsiJwt: createJitsiJwt({
        roomName: getRoomName(meeting.code),
        userName: "Host",
        userId: String(req.hostId),
        isModerator: true,
      }),
    });
  } catch (err) {
    res.status(500).json({ error: "Could not create room token", details: err.message });
  }
});

module.exports = router;

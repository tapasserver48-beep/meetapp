const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Host = require("../models/Host");

const router = express.Router();

// POST /api/auth/signup
router.post("/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: "name, email, password are required" });
    }

    const existing = await Host.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ error: "Email already registered" });

    const passwordHash = await bcrypt.hash(password, 10);
    const host = await Host.create({ name, email: email.toLowerCase(), passwordHash });

    const token = jwt.sign({ hostId: host._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.status(201).json({ token, host: { id: host._id, name: host.name, email: host.email } });
  } catch (err) {
    res.status(500).json({ error: "Signup failed", details: err.message });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const host = await Host.findOne({ email: (email || "").toLowerCase() });
    if (!host) return res.status(401).json({ error: "Invalid credentials" });

    const match = await bcrypt.compare(password, host.passwordHash);
    if (!match) return res.status(401).json({ error: "Invalid credentials" });

    const token = jwt.sign({ hostId: host._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, host: { id: host._id, name: host.name, email: host.email } });
  } catch (err) {
    res.status(500).json({ error: "Login failed", details: err.message });
  }
});

module.exports = router;

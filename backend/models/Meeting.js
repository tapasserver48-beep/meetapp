const mongoose = require("mongoose");

const meetingSchema = new mongoose.Schema(
  {
    hostId: { type: mongoose.Schema.Types.ObjectId, ref: "Host", required: true },
    code: { type: String, required: true, unique: true }, // meeting ID participants join with
    title: { type: String, default: "Untitled Meeting" },
    passwordHash: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    roomUrl: { type: String }, // returned by the video SDK room provider
  },
  { timestamps: true }
);

module.exports = mongoose.model("Meeting", meetingSchema);

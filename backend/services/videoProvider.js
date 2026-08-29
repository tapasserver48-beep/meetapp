const fs = require("fs");
const jwt = require("jsonwebtoken");

const DOMAIN = process.env.JITSI_DOMAIN || "8x8.vc";
const APP_ID = process.env.JITSI_APP_ID;
const ROOM_PREFIX = process.env.JITSI_ROOM_PREFIX || "vpaas-magic-cookie";
const PRIVATE_KEY_PATH = process.env.JITSI_PRIVATE_KEY_PATH;
const PRIVATE_KEY = process.env.JITSI_PRIVATE_KEY;
const PUBLIC_KEY_PATH = process.env.JITSI_PUBLIC_KEY_PATH;
const PUBLIC_KEY = process.env.JITSI_PUBLIC_KEY;

function getPrivateKey() {
  if (PRIVATE_KEY) return PRIVATE_KEY.replace(/\\n/g, "\n");
  if (PRIVATE_KEY_PATH) return fs.readFileSync(PRIVATE_KEY_PATH, "utf8");
  throw new Error("Missing JITSI_PRIVATE_KEY or JITSI_PRIVATE_KEY_PATH");
}

function getPublicKey() {
  if (PUBLIC_KEY) return PUBLIC_KEY.replace(/\\n/g, "\n");
  if (PUBLIC_KEY_PATH) return fs.readFileSync(PUBLIC_KEY_PATH, "utf8");
  return "";
}

function isPemPublicKey(key) {
  return /^-----BEGIN PUBLIC KEY-----[\s\S]+-----END PUBLIC KEY-----\s*$/.test(key.trim());
}

function getRoomName(code) {
  if (!APP_ID) {
    throw new Error("Missing JITSI_APP_ID");
  }

  return `${ROOM_PREFIX}-${APP_ID}/${code}`;
}

async function createVideoRoom(code) {
  return `https://${DOMAIN}/${getRoomName(code)}`;
}

function createJitsiJwt({ roomName, userName, userId, isModerator = false, expSeconds = 60 * 60 * 8 }) {
  const publicKey = getPublicKey();
  if (publicKey && !isPemPublicKey(publicKey)) {
    throw new Error("JITSI_PUBLIC_KEY must be a PEM public key with BEGIN/END PUBLIC KEY markers");
  }

  const now = Math.floor(Date.now() / 1000);
  const subject = `${ROOM_PREFIX}-${APP_ID}`;
  const payload = {
    aud: "jitsi",
    iss: process.env.JITSI_ISSUER || "chat",
    sub: subject,
    room: roomName,
    iat: now,
    nbf: now - 5,
    exp: now + expSeconds,
    context: {
      user: {
        name: userName,
        id: userId || userName,
        moderator: Boolean(isModerator),
      },
      features: {
        livestreaming: true,
        file_upload: true,
        outbound_call: true,
        sip_outbound_call: true,
        transcription: true,
        list_visitors: true,
        recording: true,
        flip: true,
      },
    },
  };

  return jwt.sign(payload, getPrivateKey(), {
    algorithm: "RS256",
    keyid: process.env.JITSI_KEY_ID || undefined,
  });
}

function getJitsiConfig(roomUrl) {
  const url = new URL(roomUrl);
  const parts = url.pathname.split("/").filter(Boolean);
  return {
    domain: url.hostname || DOMAIN,
    roomName: parts.join("/"),
  };
}

module.exports = { createVideoRoom, createJitsiJwt, getJitsiConfig, getRoomName };

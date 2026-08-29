# MeetApp

MeetApp is a premium-style meeting app with:
- Host signup/login
- Protected meeting creation
- Guest join flow with meeting code and password
- 8x8 / JaaS video embed
- Socket.io chat beside the room

## Stack
- Backend: Node.js, Express, Socket.io, MongoDB, JWT auth
- Frontend: React, Vite, react-router, socket.io-client
- Video/audio: 8x8 / JaaS

## Setup

### Backend
```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Set these values in `backend/.env`:
- `MONGO_URI`
- `JWT_SECRET`
- `CLIENT_URL`
- `JITSI_DOMAIN`
- `JITSI_APP_ID`
- `JITSI_PRIVATE_KEY_PATH` or `JITSI_PRIVATE_KEY`

### Frontend
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Set these values in `frontend/.env`:
- `VITE_API_URL`
- `VITE_JITSI_SCRIPT_SRC`

## Notes
- Hosts use your app JWT for auth.
- JaaS JWTs are generated on the backend and passed into the room embed.
- The room UI uses the same visual direction as the landing page.

## Deploy To Live

### Recommended production split
- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas

This is the best fit for this app because the backend uses Socket.io, which needs a long-lived server connection. Vercel is excellent for the frontend, but it does not support running a WebSocket server.

### Render backend setup
1. Create a new Render Web Service from your GitHub repo.
2. Set `Root Directory` to `backend`.
3. Set `Build Command` to `npm install`.
4. Set `Start Command` to `npm start`.
5. Add these environment variables:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_app_jwt_secret
CLIENT_URL=https://your-vercel-app.vercel.app

JITSI_DOMAIN=8x8.vc
JITSI_APP_ID=your_vpaas_app_id
JITSI_ROOM_PREFIX=vpaas-magic-cookie
JITSI_ISSUER=chat
JITSI_KEY_ID=your_key_id_optional
JITSI_PRIVATE_KEY_PATH=./keys/your_private_key.pem
JITSI_PUBLIC_KEY_PATH=./keys/your_public_key.pem
```

### Vercel frontend setup
1. Import the repo into Vercel.
2. Set `Root Directory` to `frontend`.
3. Add these environment variables:

```env
VITE_API_URL=https://your-render-service.onrender.com
VITE_JITSI_SCRIPT_SRC=https://8x8.vc/your-vpaas-app-id/external_api.js
```

### Key files
- The `.pub` file is the public key.
- Your backend must also have the matching private key to sign JWTs.
- If you only have the public key, JaaS JWT signing will not work yet.

### Deployment flow
1. Deploy backend on Render.
2. Deploy frontend on Vercel.
3. Set the frontend API URL to the Render backend URL.
4. Set the backend `CLIENT_URL` to the Vercel domain.
5. Test host signup, meeting creation, join flow, chat, and the room leave/end actions.

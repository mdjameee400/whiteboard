# 🎨 Whiteboard – Real-Time Collaborative Drawing & Chat Platform

A modern, real-time collaborative whiteboard application with integrated live chat, file sharing, and admin controls. Perfect for remote teams, educators, and anyone who needs to collaborate visually in real-time.

**Live demo:** Deployed on Vercel | **Tech Stack:** Next.js 16 + React 19 + Tailwind CSS + Pusher Channels + PostgreSQL

---

## ✨ Features

- **Real-Time Collaborative Drawing**
  - Multi-user simultaneous drawing with live stroke synchronization
  - Multiple brush colors and stroke width controls
  - Eraser tool with customizable size
  - Undo/Clear functionality
  - Full-screen responsive canvas

- **Live Chat System**
  - Real-time messaging with Pusher Channels
  - Floating modal chat interface triggered via "/" prefix
  - User presence awareness
  - Message timestamps and user avatars
  - Join/leave notifications

- **File Sharing**
  - Upload images (PNG, JPEG, GIF, WebP) and PDFs directly to canvas
  - Automatic file organization with Vercel Blob
  - File thumbnails in chat stream
  - Download/preview functionality
  - Admin file management and deletion

- **Security & Access Control**
  - Passcode-gated access with multi-stage authentication
  - Dynamic passcode generation with TTL (time-to-live)
  - Username-based user sessions
  - Admin authentication with HMAC-SHA256 tokens
  - Rate limiting on verify and login endpoints
  - Panic lock feature to instantly revoke all access

- **Admin Portal**
  - Live supervision dashboard with chat and activity logs
  - Granular message and file deletion
  - Passcode management (create, revoke, permanent delete)
  - Batch operations on multiple passcodes
  - Emergency controls (panic lock, site wipe)
  - Real-time audit trail of all activities

- **Modern UX**
  - Dark theme optimized for long working sessions
  - Smooth animations and transitions
  - Accessibility-first design (ARIA labels, semantic HTML)
  - Mobile-responsive layout
  - Toast notifications for user feedback

---

## 🏗️ Architecture

### Request Flow

```
User Client (React 19)
     ↓
Next.js API Routes (Serverless)
     ↓ ↓ ↓
┌────────────────────────┐
│  PostgreSQL Database   │ ← Passcodes, messages, strokes, files
├────────────────────────┤
│  Pusher Channels       │ ← Real-time event broadcasting
├────────────────────────┤
│  Vercel Blob Storage   │ ← File uploads
└────────────────────────┘
     ↓
Real-Time Updates → All Connected Clients
```

### Core Components

| Component | Responsibility |
|-----------|-----------------|
| `/app/page.tsx` | Main whiteboard UI, canvas, chat modal, gate screens |
| `/app/admin/page.tsx` | Admin dashboard, supervision, and controls |
| `/app/api/room/*` | Drawing strokes, messages, attachments storage |
| `/app/api/admin/*` | Passcode, auth, panic lock, audit operations |
| `/lib/db.ts` | Database initialization, queries, and fallback storage |
| `/lib/auth.ts` | Token generation and verification, rate limiting |
| `/lib/pusher.ts` | Real-time event broadcasting |
| `/app/globals.css` | Tailwind styles + custom CSS |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+ (we recommend 22.x)
- **pnpm** 9.x or 10.x (package manager)
- **PostgreSQL** 12+ (for persistent storage)
- **Pusher Channels** account (free tier available)
- **Vercel Blob** account (optional, for file uploads)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/whiteboard.git
   cd whiteboard
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```
   Edit `.env.local` and fill in all required values (see [Environment Variables](#-environment-variables) section).

4. **Initialize the database** (happens automatically on first API call)
   - Ensure `DATABASE_URL` is set and your PostgreSQL instance is running
   - Tables are created on demand if they don't exist

5. **Start the development server**
   ```bash
   pnpm dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

### First Time Setup

- **Whiteboard Access**
  - Default passcode: `289`
  - Enter a display name (2+ characters)
  - Start drawing and chat in real-time

- **Admin Access**
  - Navigate to `/admin`
  - Login with `ADMIN_ID` and `ADMIN_PASSWORD` from your `.env.local`
  - Manage passcodes, supervise activity, and control the system

---

## 🔐 Environment Variables

Create a `.env.local` file with the following variables:

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `DATABASE_URL` | Yes | PostgreSQL connection string | `postgresql://user:pass@localhost:5432/whiteboard` |
| `PUSHER_APP_ID` | Yes | Pusher Channels app ID | `1234567` |
| `PUSHER_KEY` | Yes | Pusher Channels key | `pk_...` |
| `PUSHER_SECRET` | Yes | Pusher Channels secret | `ps_...` |
| `PUSHER_CLUSTER` | No | Pusher cluster (default: mt1) | `mt1` |
| `VERCEL_BLOB_READ_WRITE_TOKEN` | No | Vercel Blob token for file storage | `vercel_blob_...` |
| `ADMIN_ID` | Yes | Admin username | `admin` |
| `ADMIN_PASSWORD` | Yes | Admin password (hashed in production) | `your-secure-password` |
| `JWT_SECRET` | Yes | Secret for signing admin tokens | `your-jwt-secret-key` |

**See [.env.example](.env.example) for a complete template.**

---

## 📦 Project Structure

```
whiteboard/
├── app/
│   ├── page.tsx                    # Main whiteboard page
│   ├── admin/
│   │   └── page.tsx                # Admin dashboard
│   ├── api/
│   │   ├── room/
│   │   │   └── route.ts            # Strokes, messages, attachments
│   │   ├── admin/
│   │   │   ├── auth/
│   │   │   │   └── route.ts        # Admin login
│   │   │   ├── messages/
│   │   │   │   └── route.ts        # Message/file supervision & deletion
│   │   │   ├── passcodes/
│   │   │   │   └── route.ts        # Passcode management
│   │   │   └── panic/
│   │   │       └── route.ts        # Panic lock control
│   │   ├── upload/
│   │   │   └── route.ts            # File upload handler
│   │   └── verify-pin/
│   │       └── route.ts            # Passcode verification
│   ├── globals.css                 # Global styles & Tailwind config
│   ├── layout.tsx                  # Root layout
│   └── next.config.mjs             # Next.js configuration
├── components/
│   └── ui/
│       └── button.tsx              # Reusable button component
├── lib/
│   ├── db.ts                       # Database queries & initialization
│   ├── auth.ts                     # Token generation & verification
│   ├── pusher.ts                   # Pusher event broadcasting
│   └── utils.ts                    # Utility functions
├── public/                         # Static assets
├── .env.example                    # Environment template
├── .env.local                      # Local env (git-ignored)
├── pnpm-workspace.yaml             # Workspace configuration
├── tsconfig.json                   # TypeScript config
├── tailwind.config.ts              # Tailwind CSS config
├── postcss.config.mjs              # PostCSS config
├── README.md                       # This file
├── CONTRIBUTING.md                 # Contribution guidelines
└── package.json                    # Dependencies & scripts
```

---

## 🔌 API Endpoints

### Public Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/verify-pin` | Verify passcode and generate session |
| `GET` | `/api/room?room=main` | Fetch room data (strokes, messages, files) |
| `POST` | `/api/room` | Submit stroke, message, or attachment |
| `POST` | `/api/upload` | Upload file to storage |

### Admin Endpoints (Requires Bearer Token)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/admin/auth` | Authenticate admin and get token |
| `GET` | `/api/admin/passcodes` | List all passcodes |
| `POST` | `/api/admin/passcodes` | Create new passcode |
| `DELETE` | `/api/admin/passcodes?id=X` | Revoke or delete passcode |
| `GET` | `/api/admin/messages` | Get chat, strokes, and attachments |
| `DELETE` | `/api/admin/messages?id=X` | Delete specific message |
| `DELETE` | `/api/admin/messages?attachment=X` | Delete specific file |
| `POST` | `/api/admin/panic` | Toggle panic lock |

---

## 🛠️ Development

### Running Tests

```bash
pnpm lint          # Run ESLint
pnpm type-check    # Run TypeScript checks
```

### Building for Production

```bash
pnpm build         # Build Next.js app
pnpm start         # Start production server
```

### Database Migrations

Tables are auto-created on first startup if they don't exist. For manual reset:

```sql
DROP TABLE IF EXISTS whiteboard_attachments;
DROP TABLE IF EXISTS whiteboard_messages;
DROP TABLE IF EXISTS whiteboard_strokes;
DROP TABLE IF EXISTS whiteboard_passcodes;
DROP TABLE IF EXISTS whiteboard_system_config;
DROP TABLE IF EXISTS whiteboard_rate_limit;
```

Then restart the server to reinitialize.

---

## 🚀 Deployment

### Deploy to Vercel

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "deploy: ready for production"
   git push origin main
   ```

2. **Connect to Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Import your GitHub repository
   - Select "Next.js" as the framework

3. **Set Environment Variables**
   - In Vercel Dashboard → Project Settings → Environment Variables
   - Add all variables from `.env.example`
   - Ensure `DATABASE_URL` points to your production PostgreSQL instance

4. **Deploy**
   - Click "Deploy"
   - Vercel automatically builds and deploys
   - Check deployment status and logs

### Database Setup for Production

- Use **PostgreSQL on Vercel Storage**, **AWS RDS**, or **Supabase**
- Update `DATABASE_URL` in production environment
- Ensure TLS is enabled for secure connections

---

## 📋 Features Breakdown

### Whiteboard Canvas
- HTML5 Canvas API for drawing
- Stroke serialization to JSON (points, color, width)
- Undo via array slice
- Real-time sync via Pusher

### Chat System
- Floating modal triggered by "/" button in header
- Close via Escape key or clicking outside
- Message persistence in PostgreSQL
- Auto-refresh every 3 seconds in admin panel

### File Uploads
- Accepts PNG, JPEG, GIF, WebP, PDF
- Stores in Vercel Blob or filesystem
- Displays as thumbnails in chat
- Admin can delete any file

### Admin Controls
- **Passcode Management:** Generate, revoke, delete, batch operations
- **Live Supervision:** Real-time message and stroke logs
- **Emergency Lock:** Instant panic lock revokes all access
- **Site Wipe:** Clear all data across all rooms
- **Rate Limiting:** Protection against brute-force attacks

---

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for:
- Fork and branch naming conventions
- Commit message standards
- Pull request process
- Code style and linting requirements

---

## 📄 License

MIT License – See LICENSE file for details.

---

## 🆘 Troubleshooting

### "No existing credentials found" on Vercel inspect

Run `npx vercel inspect <deployment-id> --logs` to view build logs. Common issues:
- Missing environment variables → Set them in Vercel Dashboard
- pnpm lockfile mismatch → Run `pnpm install --no-frozen-lockfile` locally, commit, and push

### Messages not appearing in admin panel

- Ensure PostgreSQL is running and `DATABASE_URL` is correct
- Check if `whiteboard_messages` table exists: `SELECT * FROM whiteboard_messages;`
- Verify Pusher credentials are correct
- Restart the development server

### Chat modal stuck or not closing

- Clear browser localStorage: `localStorage.clear()`
- Hard refresh the page (Ctrl+Shift+R or Cmd+Shift+R)
- Check browser console for JavaScript errors

### File uploads failing

- Verify `VERCEL_BLOB_READ_WRITE_TOKEN` is set (optional but recommended)
- Check file size limits (max 10MB recommended)
- Ensure file type is in accepted list (PNG, JPEG, GIF, WebP, PDF)

---

## 📞 Support

- **Issue Tracker:** [GitHub Issues](https://github.com/yourusername/whiteboard/issues)
- **Discussions:** [GitHub Discussions](https://github.com/yourusername/whiteboard/discussions)
- **Docs:** See this README and inline code comments

---

**Built with ❤️ for real-time collaboration.**

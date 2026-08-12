# Whiteboard & Real-Time Workspace

A minimalist, high-contrast collaborative whiteboard app with integrated real-time communication tools designed for seamless visual collaboration.

---

## 🚀 Quick Demo Access (For Testing)

To explore the tools and features inside the application, use the public demo access code below on the entry screen:

* **Demo Access Passcode:** `123` *(or any passcode shared by your host)*

---

## 🧐 What's Inside & Key Features

This application combines dynamic visual drawing tools with a concealed real-time communication channel.

### 🎨 1. Real-Time Interactive Canvas
* **Freehand Drawing:** Multiple brush styles, colors, and line thicknesses.
* **Canvas Controls:** Clear canvas, undo/redo actions, and real-time canvas synchronization across connected devices.
* **Privacy Controls:** Blurry overlay screen upon arrival until a valid access code is entered.

### 💬 2. Concealed Communication Suite
* **Stealth Trigger:** Access the live communication panel directly using the keybinding shortcut (`/`) or by clicking the `/` prefix in the top navbar.
* **File & Image Sharing:** Drag and drop or upload images and document attachments with direct inline download links for connected users.
* **Privacy Mode:** Messages and attachments are masked/blurred by default until clicked or toggled, preventing unauthorized shoulder-peeking.

---

## 🎯 Purpose of the Project

This project was built to solve two primary challenges:
1. **Seamless Visual Collaboration:** Providing a minimal, lag-free whiteboard for real-time brainstorming and drawing.
2. **Privacy-Focused Interaction:** Offering a discreet communication interface embedded within a drawing workspace, eliminating clutter while maintaining privacy.

---

## 🛠️ Tech Stack

* **Frontend:** React, Tailwind CSS, Lucide Icons
* **Real-time Engine:** Pusher Channels
* **Database & Storage:** Serverless PostgreSQL (Neon)
* **Hosting:** Vercel

---

## ✨ Core Features

- **Real-Time Collaborative Drawing**
  - Multi-user simultaneous drawing with live stroke synchronization
  - Multiple brush colors and stroke width controls
  - Eraser tool with customizable size
  - Undo/Clear functionality
  - Full-screen responsive canvas

- **Live Chat System**
  - Real-time messaging with Pusher Channels
  - Floating modal chat interface triggered via "/" prefix in top-left
  - **Global "/" keyboard shortcut** to toggle chat from anywhere (canvas, dashboard, etc.)
  - Keyboard shortcut safely ignored when typing in inputs/textareas
  - Press `Escape` to instantly close chat modal
  - Click outside modal to dismiss without leaving indicators
  - User presence awareness with message timestamps and user avatars
  - Admin-controlled message deletion capability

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

## ⌨️ Keyboard Shortcuts & User Interactions

### Chat Toggle

| Trigger | Action | Details |
|---------|--------|---------|
| **`/` key** | Toggle chat modal | Works from anywhere (canvas, dashboard, inputs except active text fields) |
| **Click `/` button** | Toggle chat modal | Located in top-left before username (e.g., "/ username") |
| **`Escape` key** | Close chat | Instantly hides chat modal if open |
| **Click outside** | Close chat | Clicking anywhere outside the modal dismisses it |

### Canvas & Drawing

| Trigger | Action |
|---------|--------|
| **Click & Drag** | Draw stroke on canvas |
| **Tool buttons** | Select pencil, eraser, or clear |
| **Color buttons** | Change brush color (5 options) |
| **Width slider** | Adjust stroke thickness (1-8px) |
| **Undo button** | Undo last stroke |

### Smart "/" Key Behavior

The "/" key intelligently detects context:
- ✅ **Works in these situations:**
  - Idle on canvas (no drawing)
  - Idle on dashboard/header
  - Anywhere outside text inputs
  
- ❌ **Ignored in these situations:**
  - Typing in passcode input field
  - Typing in chat message input
  - Typing in any `<input>` or `<textarea>` element
  - Typing in contenteditable elements

This prevents accidental chat toggles while entering data!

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
- HTML5 Canvas API for drawing with real-time synchronization
- Stroke serialization to JSON (points, color, width, eraser flag)
- Undo functionality via array slice operations
- Real-time sync via Pusher Channels to all connected clients
- Support for multiple brush colors (5 options)
- Adjustable stroke width (1-8px)
- Eraser tool with configurable size

### Chat System
- **Floating Modal UI:** Minimal, unobtrusive chat interface
- **Global "/" Key Trigger:** Toggle chat from anywhere on the app
  - Works from canvas, dashboard, or any element
  - Safely ignored when typing in input/textarea fields
  - Prevents accidental chat toggles during data entry
- **Multiple Close Methods:**
  - Press `Escape` key to instantly close
  - Click the "/" button in top-left
  - Click outside the modal to dismiss
- **Message Persistence:** All messages stored in PostgreSQL
- **Real-Time Updates:** Live message sync via Pusher Channels
- **Admin Controls:** Admins can delete individual messages
- **User Avatars:** Display user initials for easy identification
- **Message Timestamps:** Each message shows time sent

### File Uploads
- **Accepted Formats:** PNG, JPEG, GIF, WebP, PDF
- **Storage:** Vercel Blob or filesystem fallback
- **Preview:** Thumbnails displayed in chat stream
- **Admin Management:** Delete any uploaded file via admin panel
- **File Metadata:** Shows filename, size, upload time

### Admin Controls
- **Passcode Management:** 
  - Generate new dynamic passcodes
  - Set TTL (time-to-live) expiration
  - Revoke or permanently delete passcodes
  - Batch operations on multiple passcodes
- **Live Supervision:**
  - Real-time message and stroke logs
  - File/attachment monitoring
  - User activity tracking
- **Granular Deletion:**
  - Delete specific messages
  - Delete individual files
  - Clear entire room content
- **Emergency Controls:**
  - Instant panic lock (revokes all access)
  - Global site wipe (clear all data)
- **Security:**
  - Rate limiting on verify and login endpoints
  - HMAC-SHA256 token generation for admin sessions
  - Session expiration tracking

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

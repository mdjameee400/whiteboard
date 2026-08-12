# Environment Configuration Guide - Passcode-Based Room Isolation

## Setup Instructions

### 1. Identify Your Pusher Credentials

If you already have Pusher set up (backend working), you'll have:
- `PUSHER_APP_ID` 
- `PUSHER_KEY` (public key)
- `PUSHER_SECRET` (secret key)
- `PUSHER_CLUSTER` (typically 'mt1')

### 2. Add Frontend Environment Variables

The key change is adding **frontend** support for Pusher. Create or update your `.env.local` file:

```env
# Existing Backend Variables (keep these as-is)
PUSHER_APP_ID=your_app_id_here
PUSHER_KEY=your_public_key_here
PUSHER_SECRET=your_secret_key_here
PUSHER_CLUSTER=mt1

# NEW: Frontend Variables (add these)
NEXT_PUBLIC_PUSHER_KEY=your_public_key_here
NEXT_PUBLIC_PUSHER_CLUSTER=mt1
```

**Important:** 
- The `PUSHER_KEY` (public key) is safe to expose on the frontend as `NEXT_PUBLIC_PUSHER_KEY`
- Never expose `PUSHER_SECRET` on the frontend
- The `NEXT_PUBLIC_` prefix is required for Next.js to expose variables to the browser

### 3. Verify Your Configuration

In your `next.config.mjs` (if needed), ensure public env vars are accessible:

```javascript
export default {
  // ... other config
  env: {
    // Usually not needed - env vars with NEXT_PUBLIC_ are automatic
  }
}
```

### 4. Deployment Considerations

#### For Vercel:
1. Go to Settings → Environment Variables
2. Add both backend and frontend variables:
   - `PUSHER_APP_ID`
   - `PUSHER_KEY`
   - `PUSHER_SECRET`
   - `PUSHER_CLUSTER`
   - `NEXT_PUBLIC_PUSHER_KEY`
   - `NEXT_PUBLIC_PUSHER_CLUSTER`
3. Redeploy your application

#### For Docker/Self-Hosted:
Update your environment file before running:

```bash
# .env or docker-compose.yml
PUSHER_APP_ID=your_value
PUSHER_KEY=your_value
PUSHER_SECRET=your_value
PUSHER_CLUSTER=mt1
NEXT_PUBLIC_PUSHER_KEY=your_value
NEXT_PUBLIC_PUSHER_CLUSTER=mt1
```

#### For GitHub Actions/CI/CD:
Add secrets to your repository:
```yaml
- PUSHER_APP_ID
- PUSHER_KEY
- PUSHER_SECRET
- PUSHER_CLUSTER
- NEXT_PUBLIC_PUSHER_KEY
- NEXT_PUBLIC_PUSHER_CLUSTER
```

### 5. Testing Real-Time Features

After deployment, test that real-time updates work:

1. Open two browser tabs with different passcodes
2. In tab 1 (passcode 123): Draw a stroke, send a message
3. Verify tab 2 (passcode 289): Still shows empty canvas/no message
4. Refresh tab 1: Verify your data persisted correctly

If real-time updates don't appear:
1. Open browser DevTools (F12) → Console
2. Look for: `"Pusher key not configured. Real-time updates disabled."` warning
3. Check if `NEXT_PUBLIC_PUSHER_KEY` environment variable is set
4. Verify the key matches your actual Pusher public key

### 6. Optional: Verify Pusher Connection

In browser console, you can test Pusher:

```javascript
// Check if Pusher key is available
console.log(process.env.NEXT_PUBLIC_PUSHER_KEY)

// Should output your public key if configured correctly
```

## Troubleshooting

### Real-time updates not working?
- ❌ Check: `NEXT_PUBLIC_PUSHER_KEY` environment variable is missing
  - ✅ Solution: Add it to `.env.local` and restart dev server

- ❌ Check: Environment variable not prefixed with `NEXT_PUBLIC_`
  - ✅ Solution: Frontend can only access variables with this prefix

- ❌ Check: Dev server started before env vars were set
  - ✅ Solution: Stop dev server, set variables, restart with `npm run dev`

### Different passcodes still see same data?
- ❌ Check: Old data in 'main' room not migrated
  - ✅ Solution: See Data Migration section below

### 401 Unauthorized errors?
- ❌ Check: `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET` are incorrect
  - ✅ Solution: Verify credentials in Pusher dashboard

## Data Migration (Optional)

If you have existing data in the 'main' room and want to preserve it:

### Option 1: Assign to a specific passcode
```sql
-- Reassign all 'main' room data to passcode 123
UPDATE whiteboard_messages SET room_id = '123' WHERE room_id = 'main';
UPDATE whiteboard_strokes SET room_id = '123' WHERE room_id = 'main';
UPDATE whiteboard_attachments SET room_id = '123' WHERE room_id = 'main';
```

### Option 2: Clear old data (recommended for fresh start)
```sql
-- Delete all data in 'main' room (cannot be undone!)
DELETE FROM whiteboard_messages WHERE room_id = 'main';
DELETE FROM whiteboard_strokes WHERE room_id = 'main';
DELETE FROM whiteboard_attachments WHERE room_id = 'main';
```

## Quick Reference: Before vs After

### Before (Vulnerable)
```
passcode 123 → room_id 'main'
passcode 289 → room_id 'main'  
Result: Both see same data ❌
```

### After (Fixed)
```
passcode 123 → room_id '123'
passcode 289 → room_id '289'
Result: Isolated data ✅
```

## Support

If you encounter issues:
1. Check environment variables are set correctly
2. Verify Pusher credentials in Pusher dashboard
3. Check browser console for error messages
4. Review server logs for API errors
5. Ensure database queries include passcode filtering (already implemented)

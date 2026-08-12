# Data Leakage Security Fix - Passcode-Based Room Isolation

## Overview
Fixed a critical data leakage vulnerability where users entering different passcodes (e.g., 123 vs 289) could access the same chat messages and whiteboard canvas strokes. Implemented comprehensive passcode-based room isolation across the entire application.

## Changes Made

### 1. Frontend Updates (`app/page.tsx`)

#### State Management
- **Added** `passcode` state to track the current user's passcode
- **Modified** SWR fetch URL to use dynamic passcode parameter: `/api/room?passcode=${encodeURIComponent(passcode)}`
- **Updated** form submission logic to store passcode before moving to username entry

```typescript
const [passcode, setPasscode] = useState('')
const { data, mutate } = useSWR(
  stage === 'ready' ? `/api/room?passcode=${encodeURIComponent(passcode)}` : null,
  fetcher,
  // ...
)
```

#### API Communication
- **Modified** POST requests to include `passcode` parameter in request body instead of hardcoded `room: 'main'`
- All data mutations now pass the active passcode

```typescript
const post = async (body: Record<string, unknown>) => {
  const res = await fetch('/api/room', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode, username, ...body }),
  })
  // ...
}
```

#### Real-Time Updates (Pusher Integration)
- **Added** Pusher import: `import Pusher from 'pusher-js'`
- **Implemented** dynamic Pusher channel subscription based on passcode: `room-${passcode}`
- **Bound** event listeners for: `new-message`, `new-stroke`, `new-attachment`
- Properly cleanup Pusher connections on unmount

```typescript
useEffect(() => {
  if (stage !== 'ready' || !passcode) return

  const pusherKey = process.env.NEXT_PUBLIC_PUSHER_KEY
  const pusherCluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER || 'mt1'

  if (!pusherKey) {
    console.warn('Pusher key not configured. Real-time updates disabled.')
    return
  }

  const pusher = new Pusher(pusherKey, { cluster: pusherCluster })
  const channel = pusher.subscribe(`room-${passcode}`)
  
  channel.bind('new-message', () => mutate())
  channel.bind('new-stroke', () => mutate())
  channel.bind('new-attachment', () => mutate())

  return () => {
    channel.unbind_all()
    pusher.unsubscribe(`room-${passcode}`)
    pusher.disconnect()
  }
}, [stage, passcode, mutate])
```

### 2. Backend API Updates

#### `/api/room/route.ts` (Main Data Endpoint)
- **Changed** parameter from `room` to `passcode` in both GET and POST handlers
- **Updated** all database queries to filter by `room_id = $1` where $1 is now the passcode
- **Modified** Pusher broadcasts to use dynamic channel name: `room-${passcode}` instead of hardcoded `'whiteboard-channel'`
- **Added** passcode validation - returns 400 error if passcode is missing

```typescript
// GET - Retrieve data for specific passcode
const passcode = searchParams.get('passcode')
if (!passcode) return NextResponse.json({ error: 'Passcode is required' }, { status: 400 })

const [strokes, messages, attachments] = await Promise.all([
  client.query('SELECT ... FROM whiteboard_strokes WHERE room_id = $1 ORDER BY created_at ASC', [passcode]),
  client.query('SELECT ... FROM whiteboard_messages WHERE room_id = $1 ORDER BY created_at ASC LIMIT 100', [passcode]),
  client.query('SELECT ... FROM whiteboard_attachments WHERE room_id = $1 ORDER BY created_at ASC LIMIT 100', [passcode]),
])

// POST - Save data with passcode
if (body.type === 'message') {
  const result = await client.query(
    'INSERT INTO whiteboard_messages (room_id, username, text) VALUES ($1, $2, $3) RETURNING ...',
    [passcode, username, body.text.trim()]
  )
  await broadcastPusherEvent(`room-${passcode}`, 'new-message', msg)
}
```

#### `/api/admin/messages/route.ts` (Admin Operations)
- **Updated** Pusher channels:
  - Room-specific deletions → `room-${targetRoom}`
  - Bulk/admin operations → `whiteboard-admin`
- **Ensures** admin operations target only their intended rooms

#### `/api/admin/panic/route.ts` (Emergency Lock)
- **Changed** system-level broadcasts to use `whiteboard-admin` channel
- Allows targeted admin notifications without affecting individual rooms

#### `/api/admin/passcodes/route.ts` (Passcode Management)
- **Updated** all session-revoked broadcasts to use `whiteboard-admin` channel
- Proper isolation for admin-level operations

### 3. Database Structure
**No schema changes required** - The existing `room_id` column is reused to store the passcode value instead of the hardcoded 'main' string.

- `whiteboard_strokes`: room_id stores passcode
- `whiteboard_messages`: room_id stores passcode  
- `whiteboard_attachments`: room_id stores passcode

### 4. Pusher Channel Architecture

**Three Channel Types:**

1. **Room-Specific Channels** (`room-${passcode}`)
   - Used for data synchronization within a passcode room
   - Events: `new-message`, `new-stroke`, `new-attachment`, `clear-event`, `chat-cleared`
   - Automatically subscribed to when user enters 'ready' stage

2. **Admin Channel** (`whiteboard-admin`)
   - Used for system-level operations
   - Events: `message-deleted`, `attachment-deleted`, `session-revoked`, `system-locked`, `clear-event`, `chat-cleared`
   - For admin panel/dashboard monitoring only

3. **Legacy Compatibility**
   - Removed all references to hardcoded `'whiteboard-channel'`

## Environment Variables Required

Add the following to your `.env.local` or deployment environment:

```env
# Backend - Server-side Pusher (already in use)
PUSHER_APP_ID=your_app_id
PUSHER_KEY=your_public_key
PUSHER_SECRET=your_secret_key
PUSHER_CLUSTER=mt1

# Frontend - Client-side Pusher (NEW - required for real-time updates)
NEXT_PUBLIC_PUSHER_KEY=your_public_key
NEXT_PUBLIC_PUSHER_CLUSTER=mt1
```

**Note:** The `PUSHER_KEY` value is your public key and is safe to expose on the frontend as `NEXT_PUBLIC_PUSHER_KEY`.

## Migration Steps

1. **Deploy Backend Changes**
   - Update `/api/room/route.ts` with new passcode filtering
   - Update admin endpoints with new Pusher channels

2. **Deploy Frontend Changes**
   - Update `app/page.tsx` with Pusher integration and passcode handling
   - Ensure environment variables are configured

3. **Verify Environment Variables**
   - Confirm `NEXT_PUBLIC_PUSHER_KEY` is set in frontend environment
   - Confirm existing Pusher environment variables are set for backend

4. **Testing**
   - Create two different passcodes (e.g., 123 and 289)
   - Login with passcode 123, draw on canvas and send chat message
   - Login with passcode 289, verify you see empty canvas and no chat history
   - Login with passcode 123 again, verify your previous data is intact

## Security Benefits

✅ **Data Isolation** - Each passcode has completely isolated data  
✅ **Real-Time Isolation** - Pusher channels prevent cross-passcode event propagation  
✅ **API Validation** - Backend enforces passcode requirement on all queries  
✅ **Admin Operations** - Separate channel prevents interference with user rooms  
✅ **No Legacy Contamination** - All new data stored with correct room_id (passcode)

## Backward Compatibility

⚠️ **WARNING:** Existing data in 'main' room will not be accessible after this update.

If you need to preserve existing data:
1. Before deploying, run migration script to reassign data to appropriate passcodes
2. Or manually update the database: `UPDATE whiteboard_messages SET room_id = 'your-passcode' WHERE room_id = 'main'`

## Testing Checklist

- [ ] Different passcodes have isolated message history
- [ ] Different passcodes have isolated canvas strokes
- [ ] Pusher real-time events only appear in correct room
- [ ] Admin delete operations work correctly
- [ ] Panic lock triggers without affecting room data
- [ ] Passcode revocation prevents access
- [ ] File attachments are isolated by passcode

## Files Modified

1. `app/page.tsx` - Frontend Pusher integration and passcode handling
2. `app/api/room/route.ts` - Main API endpoint with passcode filtering
3. `app/api/admin/messages/route.ts` - Admin deletion with room-specific channels
4. `app/api/admin/panic/route.ts` - Emergency lock with admin channel
5. `app/api/admin/passcodes/route.ts` - Passcode management with admin channel

## Files NOT Modified (No changes needed)

- `lib/db.ts` - Database schema and queries remain compatible
- `lib/pusher.ts` - Pusher utility functions are generic
- `app/api/upload/route.ts` - File upload endpoint (passive, works with room_id)
- `app/api/file/route.ts` - File serving endpoint (no room isolation needed)
- `app/api/verify-pin/route.ts` - PIN verification (no changes needed)

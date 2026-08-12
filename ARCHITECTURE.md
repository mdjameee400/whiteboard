# Architecture Guide - Passcode-Based Room Isolation

## System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                     WHITEBOARD APPLICATION                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│  │  Session 123     │  │  Session 289     │  │  Session 456     │
│  │  (Passcode 123)  │  │  (Passcode 289)  │  │  (Passcode 456)  │
│  │                  │  │                  │  │                  │
│  │  Canvas          │  │  Canvas          │  │  Canvas          │
│  │  Chat            │  │  Chat            │  │  Chat            │
│  └────────┬─────────┘  └────────┬─────────┘  └────────┬─────────┘
│           │                     │                     │
│    ┌──────▼─────────────────────▼─────────────────────▼────────┐
│    │          FRONTEND (app/page.tsx)                          │
│    │  • Subscribe to room-123 channel                          │
│    │  • Subscribe to room-289 channel                          │
│    │  • Subscribe to room-456 channel                          │
│    │  • Pass passcode in all API calls                         │
│    └──────┬──────────────────────────────────────────────────┬─┘
│           │                                                  │
│    ┌──────▼────────────────────────────────────────────────▼──┐
│    │       PUSHER (Real-Time Event Bus)                       │
│    │                                                          │
│    │  ┌──────────────────┐  ┌──────────────────┐             │
│    │  │ Channel: room-123│  │ Channel: room-289│             │
│    │  │ Events:          │  │ Events:          │             │
│    │  │ • new-message    │  │ • new-message    │             │
│    │  │ • new-stroke     │  │ • new-stroke     │             │
│    │  │ • new-attachment │  │ • new-attachment │             │
│    │  └──────────────────┘  └──────────────────┘             │
│    │                                                          │
│    │  ┌─────────────────────────────────────────────┐        │
│    │  │ Channel: whiteboard-admin                   │        │
│    │  │ (Admin operations - system-level events)    │        │
│    │  └─────────────────────────────────────────────┘        │
│    └──────┬──────────────────────────────────────────────────┘
│           │
│    ┌──────▼────────────────────────────────────────────────┐
│    │         BACKEND APIS (NextJS Route Handlers)          │
│    │                                                       │
│    │  ┌────────────────────────────────────────────────┐  │
│    │  │ GET /api/room?passcode=123                     │  │
│    │  │ POST /api/room { passcode, type, data }        │  │
│    │  │ - Filters all queries by room_id = passcode    │  │
│    │  │ - Broadcasts to room-${passcode} channel       │  │
│    │  └────────────────────────────────────────────────┘  │
│    │                                                       │
│    │  ┌────────────────────────────────────────────────┐  │
│    │  │ POST /api/verify-pin { passcode }              │  │
│    │  │ - Validates passcode exists and is active      │  │
│    │  │ - Increments usage counter                     │  │
│    │  └────────────────────────────────────────────────┘  │
│    │                                                       │
│    │  ┌────────────────────────────────────────────────┐  │
│    │  │ DELETE /api/admin/messages                     │  │
│    │  │ - Deletes content by room_id (passcode)        │  │
│    │  │ - Broadcasts to room-${passcode} channel       │  │
│    │  └────────────────────────────────────────────────┘  │
│    │                                                       │
│    │  ┌────────────────────────────────────────────────┐  │
│    │  │ POST /api/admin/panic (Panic Lock)             │  │
│    │  │ - Revokes all active passcodes                 │  │
│    │  │ - Broadcasts to whiteboard-admin channel       │  │
│    │  └────────────────────────────────────────────────┘  │
│    │                                                       │
│    │  ┌────────────────────────────────────────────────┐  │
│    │  │ DELETE /api/admin/passcodes                    │  │
│    │  │ - Revokes/deletes passcodes                    │  │
│    │  │ - Broadcasts to whiteboard-admin channel       │  │
│    │  └────────────────────────────────────────────────┘  │
│    │                                                       │
│    └──────┬───────────────────────────────────────────────┘
│           │
│    ┌──────▼────────────────────────────────────────────────┐
│    │         DATABASE (PostgreSQL)                         │
│    │                                                       │
│    │  ┌─────────────────────────────────────────────────┐ │
│    │  │ whiteboard_messages                             │ │
│    │  │ id | room_id(passcode) | username | text | ... │ │
│    │  │ 1  │ 123               │ Alice   │ ...  │     │ │
│    │  │ 2  │ 289               │ Bob     │ ...  │     │ │
│    │  │ 3  │ 123               │ Alice   │ ...  │     │ │
│    │  └─────────────────────────────────────────────────┘ │
│    │                                                       │
│    │  ┌─────────────────────────────────────────────────┐ │
│    │  │ whiteboard_strokes                              │ │
│    │  │ id | room_id(passcode) | points | color | ... │ │
│    │  │ 1  │ 123               │ [...] │ #FF0000│     │ │
│    │  │ 2  │ 289               │ [...] │ #0000FF│     │ │
│    │  └─────────────────────────────────────────────────┘ │
│    │                                                       │
│    │  ┌─────────────────────────────────────────────────┐ │
│    │  │ whiteboard_attachments                          │ │
│    │  │ id | room_id(passcode) | pathname | ... │      │ │
│    │  │ 1  │ 123               │ /blob... │     │      │ │
│    │  │ 2  │ 289               │ /blob... │     │      │ │
│    │  └─────────────────────────────────────────────────┘ │
│    │                                                       │
│    │  ┌─────────────────────────────────────────────────┐ │
│    │  │ whiteboard_passcodes                            │ │
│    │  │ id | code_hash | raw_display | status | ... │  │ │
│    │  │ 1  │ hash123   │ 123        │ active │     │  │ │
│    │  │ 2  │ hash289   │ 289        │ active │     │  │ │
│    │  └─────────────────────────────────────────────────┘ │
│    │                                                       │
│    └───────────────────────────────────────────────────────┘
│
└─────────────────────────────────────────────────────────────────┘
```

## Data Flow Diagrams

### 1. User Login Flow

```
User Enter Passcode (123)
        ↓
POST /api/verify-pin { passcode: "123" }
        ↓
Backend: Hash passcode and check whiteboard_passcodes table
        ↓
Query: SELECT * FROM whiteboard_passcodes WHERE raw_display = '123'
        ↓
✅ Valid → Return { success: true }
        ↓
Frontend: Store passcode = '123' in React state
        ↓
Frontend: Redirect to username entry screen
        ↓
User Enter Username (Alice)
        ↓
Frontend: Store username = 'Alice' in React state
        ↓
Frontend: Set stage = 'ready'
        ↓
Frontend: Subscribe to Pusher channel `room-123`
        ↓
Frontend: Start fetching data with `/api/room?passcode=123`
        ↓
✅ User can now access isolated room for passcode 123
```

### 2. Message Send Flow

```
User Types Message and Clicks Send
        ↓
Frontend: Call post({ type: 'message', text: 'Hello' })
        ↓
POST /api/room {
  passcode: '123',
  username: 'Alice',
  type: 'message',
  text: 'Hello'
}
        ↓
Backend: Validate passcode exists
        ↓
Backend: INSERT INTO whiteboard_messages 
         (room_id, username, text) 
         VALUES ('123', 'Alice', 'Hello')
        ↓
Backend: Call broadcastPusherEvent(`room-123`, 'new-message', messageData)
        ↓
Pusher: Route event ONLY to subscribers of channel `room-123`
        ↓
Frontend (Passcode 123): Receive event, call mutate() to refresh data
        ↓
Frontend (Passcode 289): NO EVENT RECEIVED (different channel)
        ↓
Frontend (Passcode 123): Re-fetch /api/room?passcode=123
        ↓
Backend: Query messages WHERE room_id = '123'
        ↓
✅ Message appears only in Passcode 123 session
```

### 3. Canvas Draw Flow

```
User Draws on Canvas
        ↓
Frontend: Create stroke object
        ↓
Frontend: Call post({ type: 'stroke', points: [...], color: '#FF0000', width: 3 })
        ↓
POST /api/room {
  passcode: '123',
  username: 'Alice',
  type: 'stroke',
  points: [...coordinates...],
  color: '#FF0000',
  width: 3
}
        ↓
Backend: INSERT INTO whiteboard_strokes 
         (room_id, username, points, color, width) 
         VALUES ('123', 'Alice', '...', '#FF0000', 3)
        ↓
Backend: Broadcast to `room-123` channel only
        ↓
Frontend (123): Receives stroke, updates canvas immediately
        ↓
Frontend (289): Receives nothing from `room-289` channel
        ↓
✅ Stroke visible only in Passcode 123 session
```

### 4. Admin Delete Flow

```
Admin User Deletes Room 123 Content
        ↓
Admin Panel: POST /api/admin/messages/delete
             { room: '123' }
        ↓
Backend: Verify admin token
        ↓
Backend: DELETE FROM whiteboard_strokes WHERE room_id = '123'
         DELETE FROM whiteboard_messages WHERE room_id = '123'
         DELETE FROM whiteboard_attachments WHERE room_id = '123'
        ↓
Backend: broadcastPusherEvent(`room-123`, 'chat-cleared', {...})
         broadcastPusherEvent(`room-123`, 'clear-event', {...})
        ↓
Pusher: Route ONLY to `room-123` subscribers
        ↓
Frontend (123): Receives clear event, refreshes data
                Shows empty canvas and chat
        ↓
Frontend (289): Receives nothing
                Canvas and chat remain intact
        ↓
✅ Room 123 cleared, Room 289 unaffected
```

## Key Design Decisions

### 1. Why use room_id for passcode?
- **Simplicity**: No schema changes needed
- **Compatibility**: Existing database structure works perfectly
- **Efficiency**: Uses existing index on room_id

### 2. Why separate Pusher channels?
- **Isolation**: Events can't leak to other rooms
- **Scalability**: Pusher automatically routes to correct subscribers
- **Real-time**: Instant updates within correct room only

### 3. Why admin channel is separate?
- **Security**: Admin events don't interfere with user rooms
- **Monitoring**: Admin dashboard can listen for system events
- **Control**: Admins can't accidentally broadcast to wrong channel

### 4. Frontend environment variables
- **NEXT_PUBLIC_PUSHER_KEY**: Public key, safe to expose
- **NEXT_PUBLIC_PUSHER_CLUSTER**: Cluster configuration
- **NEVER expose**: PUSHER_SECRET (server-only)

## Security Principles Applied

### 1. Defense in Depth
- Database filtering (WHERE room_id = $1)
- Pusher channel isolation
- Frontend state management
- API parameter validation

### 2. Principle of Least Privilege
- Each user can only access their passcode
- Each admin action targets specific room
- Panic lock can revoke all at once when needed

### 3. Data Integrity
- No cross-contamination possible
- Passcode required on all requests
- Database enforces room_id on all tables

## Common Operations

### Get all messages for a passcode
```sql
SELECT * FROM whiteboard_messages 
WHERE room_id = $1 
ORDER BY created_at ASC;
```

### Clear a specific room
```sql
DELETE FROM whiteboard_messages WHERE room_id = $1;
DELETE FROM whiteboard_strokes WHERE room_id = $1;
DELETE FROM whiteboard_attachments WHERE room_id = $1;
```

### Find which rooms have data
```sql
SELECT DISTINCT room_id, COUNT(*) as items 
FROM whiteboard_messages 
GROUP BY room_id;
```

### Migrate data to new passcode
```sql
UPDATE whiteboard_messages SET room_id = $2 WHERE room_id = $1;
UPDATE whiteboard_strokes SET room_id = $2 WHERE room_id = $1;
UPDATE whiteboard_attachments SET room_id = $2 WHERE room_id = $1;
```

## Performance Considerations

### Query Optimization
- All queries filter by room_id (indexed)
- Reduces result set before any application processing
- Limits chat to 100 messages per fetch

### Pusher Efficiency
- Channels are named `room-${passcode}` (short, predictable)
- Clients only subscribe to their own channel
- No broadcast to all rooms

### Database Load
- Separation by room_id naturally distributes load
- Each query is highly filtered
- No full-table scans needed

## Troubleshooting Diagram

```
Data Leakage Detected?
        ↓
Is passcode in database query? → NO → Add passcode to WHERE clause
        ↓ YES
Is Pusher channel dynamic? → NO → Change to room-${passcode}
        ↓ YES
Is frontend passing passcode? → NO → Add to API call params
        ↓ YES
Are subscriptions isolated? → NO → Check channel names
        ↓ YES
Is database properly filtered? → Run query with passcode filter
        ↓
✅ Issue should be resolved
```

---

## Summary

The passcode isolation architecture achieves complete data separation through:

1. **Database Level**: room_id = passcode, WHERE clauses filter all data
2. **API Level**: All endpoints require and validate passcode parameter
3. **Real-Time Level**: Pusher channels automatically isolate subscribers
4. **Frontend Level**: State management tracks and passes passcode everywhere

**Result: Impossible for users with different passcodes to access each other's data.**

# Testing Guide - Passcode Isolation Verification

## Comprehensive Test Scenarios

### Pre-Test Checklist
- [ ] Application is deployed with latest changes
- [ ] Environment variables are configured (see ENVIRONMENT_SETUP.md)
- [ ] Database is accessible and updated
- [ ] Pasher is configured and running
- [ ] Two different passcodes exist (e.g., 123 and 289)

---

## Test 1: Message Isolation

### Scenario: Users with different passcodes cannot see each other's messages

**Setup:**
- Open two separate browser sessions (or use incognito)

**Session 1 (Passcode 123):**
1. Enter passcode: `123`
2. Enter username: `Alice`
3. Open chat panel (press `/` or click chat button)
4. Join chat
5. Send message: "Hello from Alice"

**Session 2 (Passcode 289):**
1. In new browser, enter passcode: `289`
2. Enter username: `Bob`
3. Open chat panel
4. Join chat
5. Observe chat history

**Expected Result:**
- ✅ Session 2 shows empty chat (no "Hello from Alice" message)
- ✅ Message counter shows 0 in Session 2
- ✅ Session 1 still shows "Hello from Alice" message

**If Failed:**
- Check if `NEXT_PUBLIC_PUSHER_KEY` is configured
- Check database: `SELECT COUNT(*) FROM whiteboard_messages WHERE room_id = '123';`
- Verify both users are in correct rooms

---

## Test 2: Canvas Stroke Isolation

### Scenario: Canvas strokes are isolated by passcode

**Session 1 (Passcode 123 continuing):**
1. Draw a red diagonal line on the canvas
2. Observe the stroke appears on the whiteboard
3. Look at attachment counter

**Session 2 (Passcode 289):**
1. Look at the whiteboard canvas
2. Observe canvas is empty (no red line)
3. Try drawing a blue circle

**Expected Result:**
- ✅ Session 2 whiteboard is completely blank
- ✅ Session 1 still shows the red line
- ✅ Session 2 can draw independently

**Database Verification:**
```sql
-- On backend, verify isolation:
SELECT COUNT(*) FROM whiteboard_strokes WHERE room_id = '123'; -- Should have 1
SELECT COUNT(*) FROM whiteboard_strokes WHERE room_id = '289'; -- Should have 1
```

**If Failed:**
- Check room_id in database
- Verify Pusher channels: `room-123` vs `room-289`
- Check frontend receives correct passcode in API calls

---

## Test 3: Real-Time Synchronization

### Scenario: Real-time updates only appear in the correct room

**Setup:**
- Two sessions still open, each with different passcode

**Session 1:**
1. Send message: "Test real-time"
2. Check Session 2 immediately

**Session 2:**
1. Message should NOT appear
2. Send message: "Only I see this"
3. Check Session 1

**Expected Result:**
- ✅ Session 1 sees "Test real-time" but NOT "Only I see this"
- ✅ Session 2 sees "Only I see this" but NOT "Test real-time"
- ✅ Updates appear in real-time (within 1 second)

**If Real-Time Not Working:**
1. Open browser DevTools (F12)
2. Go to Console tab
3. Look for Pusher connection messages
4. Verify no errors
5. Check Network tab for Pusher WebSocket connections

**Pusher Debug:**
```javascript
// In browser console, while on page:
// You should see Pusher establishing connection
// Look for messages like "Pusher : Connection established"
```

---

## Test 4: File Attachment Isolation

### Scenario: Uploaded files/images are isolated by passcode

**Session 1 (Passcode 123):**
1. Click paperclip icon to attach file
2. Select an image file
3. Wait for upload to complete
4. Verify image thumbnail appears in chat

**Session 2 (Passcode 289):**
1. Check chat - should NOT see the image
2. Verify attachment counter shows 0

**Back to Session 1:**
1. Attachment should still be visible
2. Can click image to download/view

**Expected Result:**
- ✅ Session 2 has 0 attachments
- ✅ Session 1 still has the attachment
- ✅ File URLs work only in correct passcode context

**Database Verification:**
```sql
SELECT COUNT(*) FROM whiteboard_attachments WHERE room_id = '123'; -- Should have 1
SELECT COUNT(*) FROM whiteboard_attachments WHERE room_id = '289'; -- Should have 0
```

---

## Test 5: Session Persistence

### Scenario: Data persists when revisiting with same passcode

**Session 1 (Passcode 123):**
1. Note the current strokes and messages
2. Close the browser tab
3. Open new tab and enter passcode: `123`
4. Enter username: `Alice2`

**Expected Result:**
- ✅ Canvas still shows previous strokes
- ✅ Chat shows previous messages
- ✅ All data is preserved

---

## Test 6: Admin Operations - Room Deletion

### Scenario: Admin can delete content from one room without affecting others

**Prerequisites:**
- Both sessions still have data (passcode 123 and 289)
- Admin panel access configured

**Admin Panel:**
1. Authenticate as admin
2. View all content (strokes, messages, attachments)
3. Delete by room: Select passcode 123
4. Confirm deletion

**Session 1 (Passcode 123):**
1. Refresh page
2. Observe canvas is now empty
3. Chat history is empty

**Session 2 (Passcode 289):**
1. Refresh page
2. Observe canvas STILL has the blue circle
3. Chat messages still there

**Expected Result:**
- ✅ Passcode 123 data is completely cleared
- ✅ Passcode 289 data is untouched
- ✅ Admin has fine-grained control

---

## Test 7: Panic Lock

### Scenario: Panic lock triggers without corrupting data

**Before Panic Lock:**
- Session 1 (123) has data
- Session 2 (289) has data

**Admin Panel - Engage Panic Lock:**
1. Click "PANIC LOCK" button
2. Confirm action

**Session 1 & Session 2:**
1. Should see alert: "Site has been locked by administrator"
2. Redirected to passcode entry screen
3. Verify cannot re-enter (passcodes revoked)

**After Disabling Panic Lock:**
1. Create new passcode
2. Login with new passcode
3. Verify old data still exists (from different passcodes)

**Expected Result:**
- ✅ Both sessions locked simultaneously
- ✅ System is safe from unauthorized access
- ✅ Previous room data remains in database

---

## Test 8: Passcode Expiration

### Scenario: Expired passcodes cannot access rooms

**Admin Panel:**
1. Create new passcode with 1-hour TTL
2. Note the passcode (e.g., `999`)

**Wait or Manually Expire (for testing):**
```sql
-- Manually expire a passcode for testing
UPDATE whiteboard_passcodes SET status = 'expired' WHERE raw_display = '999';
```

**Login Attempt:**
1. Try entering expired passcode `999`
2. Should receive: "Passcode has expired"

**Expected Result:**
- ✅ Cannot access with expired passcode
- ✅ User-friendly error message
- ✅ No data breach from expired credentials

---

## Test 9: Data Leakage Prevention (The Core Test)

### Scenario: Reproduce the original vulnerability and verify it's fixed

**Create Multiple Passcodes:**
1. Passcode A: `111` → Contains "SECRET DATA 111"
2. Passcode B: `222` → Contains "SECRET DATA 222"
3. Passcode C: `333` → Empty

**Populate Data:**
- Session A: Send message "SECRET DATA 111", draw unique pattern
- Session B: Send message "SECRET DATA 222", draw different pattern

**The Vulnerability Test:**
- Session C: Should see NOTHING
- Verify isolation three ways:
  1. Messages don't appear in cross-passcode sessions
  2. Canvas strokes don't appear in cross-passcode sessions  
  3. Attachments don't appear in cross-passcode sessions

**Expected Result:**
- ✅ Passcode 111 ONLY sees its data
- ✅ Passcode 222 ONLY sees its data
- ✅ Passcode 333 sees nothing
- ✅ **VULNERABILITY FIXED** ✅

---

## Test 10: Browser DevTools Verification

### Scenario: Verify API calls include passcode parameter

**Setup:**
1. Open browser DevTools (F12)
2. Go to Network tab
3. Filter for `/api/room` requests

**Observations:**
1. Check GET request: `?passcode=123` appears in URL
2. Check POST request: `passcode` appears in request body
3. Verify no hardcoded `room=main` parameters

**Expected Result:**
- ✅ All requests include correct passcode parameter
- ✅ No requests to `?room=main`
- ✅ Response data matches the requested passcode

---

## Test 11: Pusher Channel Verification

### Scenario: Verify Pusher broadcasts to correct channels only

**Browser Console JavaScript:**
```javascript
// Check if Pusher is available and which channels are subscribed
console.log(window.Pusher) // Should show Pusher instance

// Monitor Pusher events (if available in Pusher JS SDK)
// Look for subscription to "room-123" format, not "whiteboard-channel"
```

**Pusher Dashboard:**
1. Log in to Pusher dashboard
2. Select your app
3. View "Channels" tab
4. Observe channel names like `room-123`, `room-289`, NOT `whiteboard-channel`

**Expected Result:**
- ✅ Channels follow `room-${passcode}` format
- ✅ No legacy `whiteboard-channel` appears
- ✅ Each channel only has relevant connections

---

## Performance Testing (Optional)

### Load Test: Multiple Passcodes

1. Open 10+ browser tabs with different passcodes
2. Each tab: Draw on canvas, send messages, upload files
3. Monitor:
   - Database query performance (should still filter by passcode)
   - Pusher event delivery latency
   - Browser resource usage
   - No cross-contamination of data

---

## Test Report Template

Use this to document your testing:

```
Passcode Isolation Security Fix - Test Report
Date: _____________
Tester: _____________

Test 1: Message Isolation - [PASS/FAIL]
Test 2: Canvas Stroke Isolation - [PASS/FAIL]
Test 3: Real-Time Synchronization - [PASS/FAIL]
Test 4: File Attachment Isolation - [PASS/FAIL]
Test 5: Session Persistence - [PASS/FAIL]
Test 6: Admin Operations - [PASS/FAIL]
Test 7: Panic Lock - [PASS/FAIL]
Test 8: Passcode Expiration - [PASS/FAIL]
Test 9: Data Leakage Prevention - [PASS/FAIL]
Test 10: DevTools Verification - [PASS/FAIL]
Test 11: Pusher Channel Verification - [PASS/FAIL]

Overall Result: [PASS/FAIL]
Notes: _____________________________________________

Issues Found: _____________________________________________
```

---

## Rollback Procedure (If Issues Found)

If critical issues are discovered during testing:

1. Stop accepting new users (revoke all active passcodes)
2. Revert code changes to previous version
3. Investigate root cause
4. Fix issues
5. Re-test with full suite
6. Re-deploy

---

## Success Criteria

✅ All 11 tests pass
✅ No data leakage between passcodes
✅ Real-time updates work correctly
✅ Admin operations work as expected
✅ Performance is acceptable
✅ No errors in browser console
✅ Database shows proper isolation
✅ Pusher channels are correctly named

**If all above pass: SECURITY FIX IS VERIFIED AND SAFE FOR PRODUCTION** ✅

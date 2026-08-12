# Deployment Checklist - Passcode Isolation Security Fix

## Pre-Deployment

### 1. Code Review
- [ ] Review all code changes in SECURITY_FIX_SUMMARY.md
- [ ] Verify all API endpoints accept passcode parameter
- [ ] Confirm Pusher channels use dynamic names `room-${passcode}`
- [ ] Check frontend stores and passes passcode on all API calls

### 2. Environment Preparation
- [ ] Confirm PUSHER_APP_ID is set
- [ ] Confirm PUSHER_KEY is set (public key)
- [ ] Confirm PUSHER_SECRET is set (server-only)
- [ ] Confirm PUSHER_CLUSTER is set (default: mt1)
- [ ] **NEW:** Add NEXT_PUBLIC_PUSHER_KEY to frontend env
- [ ] **NEW:** Add NEXT_PUBLIC_PUSHER_CLUSTER to frontend env (or use default)
- [ ] Verify no NEXT_PUBLIC_ prefixed variables expose PUSHER_SECRET

### 3. Database Backup
- [ ] Create full database backup
- [ ] Test backup restore procedure
- [ ] Document backup location and timestamp
- [ ] Plan rollback procedure if needed

### 4. Data Migration (Choose One)
- [ ] Option A: Preserve existing data
  - [ ] Run migration SQL to assign 'main' room data to specific passcode
  - [ ] Verify data counts match before/after
- [ ] Option B: Fresh start
  - [ ] Run: DELETE FROM whiteboard_messages WHERE room_id = 'main';
  - [ ] Run: DELETE FROM whiteboard_strokes WHERE room_id = 'main';
  - [ ] Run: DELETE FROM whiteboard_attachments WHERE room_id = 'main';
- [ ] Verify data integrity after migration

### 5. Testing Environment
- [ ] Set up staging environment with latest code
- [ ] Deploy to staging with test environment variables
- [ ] Run full TESTING_GUIDE test suite in staging
- [ ] Verify all 11 test scenarios pass
- [ ] No errors in staging logs or browser console

## Deployment

### 6. Backend Deployment
- [ ] Deploy updated API routes:
  - [ ] /api/room/route.ts
  - [ ] /api/admin/messages/route.ts
  - [ ] /api/admin/panic/route.ts
  - [ ] /api/admin/passcodes/route.ts
- [ ] Verify backend starts without errors
- [ ] Check server logs for errors
- [ ] Confirm database connections working

### 7. Environment Variables (Production)
- [ ] Set PUSHER_APP_ID
- [ ] Set PUSHER_KEY
- [ ] Set PUSHER_SECRET
- [ ] Set PUSHER_CLUSTER
- [ ] **Set NEXT_PUBLIC_PUSHER_KEY** (critical!)
- [ ] **Set NEXT_PUBLIC_PUSHER_CLUSTER** (optional, defaults to mt1)
- [ ] Verify no sensitive variables in NEXT_PUBLIC_ prefixed vars

### 8. Frontend Deployment
- [ ] Deploy updated app/page.tsx with:
  - [ ] Passcode state management
  - [ ] Dynamic API calls with passcode
  - [ ] Pusher integration with passcode-based channels
- [ ] Verify frontend loads without console errors
- [ ] Check browser's Network tab for correct API calls
- [ ] Verify Pusher connects to correct channels

### 9. Verification
- [ ] Database queries include WHERE room_id = ?
- [ ] Pusher broadcasts use room-${passcode} format
- [ ] Frontend receives passcode in state
- [ ] API endpoints return 400 if passcode missing
- [ ] No hardcoded room names in production code

## Post-Deployment

### 10. Smoke Tests (Quick Verification)
- [ ] Create 2 different passcodes
- [ ] Login with passcode 1, send message
- [ ] Login with passcode 2 in different browser, verify message not visible
- [ ] Verify canvas strokes are isolated
- [ ] Verify chat history is isolated
- [ ] Verify file attachments are isolated

### 11. Monitoring
- [ ] Check application logs for errors
- [ ] Monitor database performance (query times)
- [ ] Watch Pusher dashboard for channel activity
- [ ] Monitor error rate/uptime dashboards
- [ ] Check browser console errors (user reports)

### 12. User Notification
- [ ] Notify users of upgrade if applicable
- [ ] Explain new security features
- [ ] Inform about environment changes (if any)
- [ ] Provide support contact for issues

### 13. Documentation
- [ ] Update README with new architecture (reference ARCHITECTURE.md)
- [ ] Document environment variables (reference ENVIRONMENT_SETUP.md)
- [ ] Add testing procedures to project wiki (reference TESTING_GUIDE.md)
- [ ] Update API documentation with passcode requirements

## Rollback Procedure (If Critical Issues Found)

### Immediate Actions (Within 1 Hour)
1. [ ] Notify all users
2. [ ] Stop accepting new logins (revoke all passcodes)
3. [ ] Switch to previous version (database stays the same)

### Rollback Steps
1. [ ] Revert frontend code to previous version
2. [ ] Revert backend code to previous version
3. [ ] Clear browser caches (CDN purge if applicable)
4. [ ] Clear Pusher subscriptions (disconnect all)
5. [ ] Restart services
6. [ ] Verify functionality restored

### Post-Rollback
1. [ ] Investigate root cause
2. [ ] Create detailed incident report
3. [ ] Fix identified issues
4. [ ] Re-test with full test suite
5. [ ] Schedule retry deployment

## Validation Checklist

### Confirm All Three Layers of Isolation

#### Database Layer ✅
- [ ] All queries include WHERE room_id = ?
- [ ] Test: `SELECT COUNT(*) FROM whiteboard_messages WHERE room_id = '123';` returns only messages from passcode 123
- [ ] Test: Cross-passcode queries return 0 rows

#### Pusher Layer ✅
- [ ] Channels named room-123, room-289, etc.
- [ ] Browser receives events only from subscribed channel
- [ ] Test: Message in room-123 doesn't trigger room-289 subscribers

#### API Layer ✅
- [ ] All endpoints return 400 if passcode missing
- [ ] All endpoints filter by passcode parameter
- [ ] Test: /api/room?passcode=123 returns only data for passcode 123

### Critical Security Verifications

- [ ] No data visible across different passcodes
- [ ] No passcode hardcoded as default room
- [ ] No messages leaking to unauthorized sessions
- [ ] No canvas strokes visible in wrong rooms
- [ ] No file attachments accessible across passcodes
- [ ] Admin operations affect only their target room

## Sign-Off

### Pre-Deployment Review
- [ ] Code review: _______________ Date: ______
- [ ] Security review: _______________ Date: ______
- [ ] QA approval: _______________ Date: ______

### Deployment Authorization
- [ ] DevOps Lead: _______________ Date: ______
- [ ] Project Manager: _______________ Date: ______
- [ ] Security Lead: _______________ Date: ______

### Post-Deployment Verification
- [ ] Deployment successful: Yes / No
- [ ] All smoke tests passed: Yes / No
- [ ] No critical errors: Yes / No
- [ ] Verified by: _______________ Date: ______

## Support Contacts

If issues arise during deployment:

1. **Backend Issues**: Check server logs for SQL/API errors
2. **Frontend Issues**: Check browser console for JavaScript errors
3. **Pusher Issues**: Check Pusher dashboard for connection status
4. **Database Issues**: Verify database connection and permissions
5. **General**: Reference TESTING_GUIDE.md for debugging steps

## Documentation Files

- **SECURITY_FIX_SUMMARY.md** - Complete technical changes
- **ENVIRONMENT_SETUP.md** - Environment variable configuration
- **ARCHITECTURE.md** - System design and data flow
- **TESTING_GUIDE.md** - Complete test procedures
- **This File** - Deployment checklist

## Success Criteria

✅ Deployment successful when:

1. All code deployed without errors
2. All environment variables configured
3. Frontend Pusher integration working
4. All 11 smoke tests pass
5. Database queries filtered by passcode
6. No console errors in browser
7. No data leakage between passcodes
8. Real-time updates working correctly
9. Admin operations working as expected
10. System logs show no critical errors

🎉 **Once all above verified: SECURE DEPLOYMENT COMPLETE** 🎉

---

**Deployment Date**: _______________
**Deployed By**: _______________
**Verified By**: _______________

import { NextResponse } from 'next/server'
import { verifyAdminToken } from '@/lib/auth'
import { isPanicLocked, setPanicLock, revokeAllPasscodes } from '@/lib/db'
import { broadcastPusherEvent } from '@/lib/pusher'

function checkAdminAuth(request: Request): boolean {
  const authHeader = request.headers.get('authorization')
  return verifyAdminToken(authHeader || '')
}

export async function GET(request: Request) {
  if (!checkAdminAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const locked = await isPanicLocked()
  return NextResponse.json({ panicLocked: locked })
}

export async function POST(request: Request) {
  if (!checkAdminAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const lock = Boolean(body.lock)

    await setPanicLock(lock)

    if (lock) {
      // Emergency: revoke all active passcodes and kick out active user sessions
      await revokeAllPasscodes()
      // Broadcast to admin channel for system-wide events
      await broadcastPusherEvent('whiteboard-admin', 'system-locked', { timestamp: new Date().toISOString() })
      await broadcastPusherEvent('whiteboard-admin', 'session-revoked', { passcodeId: 'all', timestamp: new Date().toISOString() })
    }

    return NextResponse.json({
      panicLocked: lock,
      message: lock ? 'Panic lock enabled. All passcodes revoked.' : 'Panic lock disabled.',
    })
  } catch (err) {
    console.error('Error toggling panic lock:', err)
    return NextResponse.json({ error: 'Failed to toggle panic lock' }, { status: 500 })
  }
}

export const dynamic = 'force-dynamic'

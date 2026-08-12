import { NextResponse } from 'next/server'
import { verifyAdminToken, hashPasscode } from '@/lib/auth'
import { getPasscodes, createPasscode, revokePasscode, deletePasscodePermanently } from '@/lib/db'
import { broadcastPusherEvent } from '@/lib/pusher'

function checkAdminAuth(request: Request): boolean {
  const authHeader = request.headers.get('authorization')
  return verifyAdminToken(authHeader || '')
}

export async function GET(request: Request) {
  if (!checkAdminAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const passcodes = await getPasscodes()
  return NextResponse.json({ passcodes })
}

export async function POST(request: Request) {
  if (!checkAdminAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    let rawCode = typeof body.passcode === 'string' ? body.passcode.trim() : ''

    // Auto-generate if empty
    if (!rawCode) {
      rawCode = Math.floor(100000 + Math.random() * 900000).toString()
    }

    const ttl = body.ttl || 'never'
    let expiresAt: string | null = null

    if (ttl === '1h') {
      expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString()
    } else if (ttl === '24h') {
      expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    }

    const codeHash = hashPasscode(rawCode)
    const created = await createPasscode(rawCode, codeHash, expiresAt)

    return NextResponse.json({ passcode: created, message: 'Passcode created successfully' })
  } catch (err) {
    console.error('Error creating passcode:', err)
    return NextResponse.json({ error: 'Failed to create passcode' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  if (!checkAdminAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(request.url)
    const idParam = searchParams.get('id')
    const isPermanent = searchParams.get('permanent') === 'true' || searchParams.get('action') === 'delete'

    let id = idParam ? parseInt(idParam, 10) : null
    let ids: number[] = []

    const body = await request.json().catch(() => ({}))
    if (!id && body.id) id = Number(body.id)
    if (Array.isArray(body.ids)) ids = body.ids.map(Number)

    // Handle bulk deletion
    if (ids.length > 0) {
      for (const singleId of ids) {
        if (isPermanent || body.permanent) {
          await deletePasscodePermanently(singleId)
        } else {
          await revokePasscode(singleId)
        }
      }
      await broadcastPusherEvent('whiteboard-channel', 'session-revoked', { passcodeId: 'bulk', timestamp: new Date().toISOString() })
      return NextResponse.json({ message: `Passcodes ${isPermanent ? 'deleted' : 'revoked'} successfully` })
    }

    if (!id) {
      return NextResponse.json({ error: 'Passcode ID required' }, { status: 400 })
    }

    if (isPermanent) {
      const success = await deletePasscodePermanently(id)
      if (success) {
        await broadcastPusherEvent('whiteboard-channel', 'session-revoked', { passcodeId: id, timestamp: new Date().toISOString() })
        return NextResponse.json({ message: 'Passcode permanently deleted' })
      }
      return NextResponse.json({ error: 'Passcode not found' }, { status: 404 })
    } else {
      const success = await revokePasscode(id)
      if (success) {
        await broadcastPusherEvent('whiteboard-channel', 'session-revoked', { passcodeId: id, timestamp: new Date().toISOString() })
        return NextResponse.json({ message: 'Passcode revoked successfully' })
      }
      return NextResponse.json({ error: 'Passcode not found' }, { status: 404 })
    }
  } catch (err) {
    console.error('Error deleting/revoking passcode:', err)
    return NextResponse.json({ error: 'Failed to delete/revoke passcode' }, { status: 500 })
  }
}

export const dynamic = 'force-dynamic'

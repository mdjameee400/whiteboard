import { NextResponse } from 'next/server'
import { getDbPool, isPanicLocked } from '@/lib/db'
import { broadcastPusherEvent } from '@/lib/pusher'

export async function GET(request: Request) {
  const locked = await isPanicLocked()
  if (locked) {
    return NextResponse.json({ error: 'System is locked by admin', locked: true }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const passcode = searchParams.get('passcode')
  
  if (!passcode) {
    return NextResponse.json({ error: 'Passcode is required' }, { status: 400 })
  }

  const pool = await getDbPool()

  if (!pool) {
    return NextResponse.json({ strokes: [], messages: [], attachments: [] })
  }

  const client = await pool.connect()
  try {
    const [strokes, messages, attachments] = await Promise.all([
      client.query('SELECT id, username, points, color, width, erase FROM whiteboard_strokes WHERE room_id = $1 ORDER BY created_at ASC', [passcode]),
      client.query('SELECT id, username, text, created_at FROM whiteboard_messages WHERE room_id = $1 ORDER BY created_at ASC LIMIT 100', [passcode]),
      client.query('SELECT id, username, pathname, filename, content_type, size, created_at FROM whiteboard_attachments WHERE room_id = $1 ORDER BY created_at ASC LIMIT 100', [passcode]),
    ])
    return NextResponse.json({ strokes: strokes.rows, messages: messages.rows, attachments: attachments.rows })
  } catch (err) {
    console.error('Error fetching room data:', err)
    return NextResponse.json({ strokes: [], messages: [], attachments: [] })
  } finally {
    client.release()
  }
}

export async function POST(request: Request) {
  const locked = await isPanicLocked()
  if (locked) {
    return NextResponse.json({ error: 'System is locked by admin', locked: true }, { status: 403 })
  }

  const body = await request.json()
  const passcode = typeof body.passcode === 'string' ? body.passcode : null
  const username = typeof body.username === 'string' ? body.username.trim().slice(0, 40) : 'Anonymous'
  
  if (!passcode) {
    return NextResponse.json({ error: 'Passcode is required' }, { status: 400 })
  }

  const pool = await getDbPool()

  if (!pool) {
    return NextResponse.json({ success: true, message: 'Recorded in transient state' })
  }

  const client = await pool.connect()
  try {
    if (body.type === 'message' && username && typeof body.text === 'string' && body.text.trim()) {
      const result = await client.query(
        'INSERT INTO whiteboard_messages (room_id, username, text) VALUES ($1, $2, $3) RETURNING id, username, text, created_at',
        [passcode, username, body.text.trim().slice(0, 500)]
      )
      const msg = result.rows[0]
      await broadcastPusherEvent(`room-${passcode}`, 'new-message', msg)
      return NextResponse.json(msg)
    }

    if (body.type === 'attachment' && username && typeof body.pathname === 'string' && typeof body.filename === 'string') {
      const result = await client.query(
        'INSERT INTO whiteboard_attachments (room_id, username, pathname, filename, content_type, size) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, username, pathname, filename, content_type, size, created_at',
        [passcode, username, body.pathname.slice(0, 300), body.filename.slice(0, 160), String(body.contentType || 'application/octet-stream').slice(0, 120), Number(body.size) || 0]
      )
      const att = result.rows[0]
      await broadcastPusherEvent(`room-${passcode}`, 'new-attachment', att)
      return NextResponse.json(att)
    }

    if (body.type === 'stroke' && username && Array.isArray(body.points)) {
      const result = await client.query(
        'INSERT INTO whiteboard_strokes (room_id, username, points, color, width, erase) VALUES ($1, $2, $3::jsonb, $4, $5, $6) RETURNING id',
        [passcode, username, JSON.stringify(body.points), body.color || '#111111', Number(body.width) || 3, Boolean(body.erase)]
      )
      const stroke = result.rows[0]
      await broadcastPusherEvent(`room-${passcode}`, 'new-stroke', { id: stroke.id, username, points: body.points, color: body.color, width: body.width, erase: body.erase })
      return NextResponse.json(stroke)
    }

    return NextResponse.json({ error: 'Invalid room event' }, { status: 400 })
  } catch (err) {
    console.error('Error posting room event:', err)
    return NextResponse.json({ error: 'Failed to save event' }, { status: 500 })
  } finally {
    client.release()
  }
}

export const dynamic = 'force-dynamic'

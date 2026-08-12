import { NextResponse } from 'next/server'
import { Pool } from 'pg'

const pool = new Pool({ connectionString: process.env.DATABASE_URL })

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const room = searchParams.get('room') || 'main'
  const client = await pool.connect()
  try {
    const [strokes, messages, attachments] = await Promise.all([
      client.query('SELECT id, username, points, color, width, erase FROM whiteboard_strokes WHERE room_id = $1 ORDER BY created_at ASC', [room]),
      client.query('SELECT id, username, text, created_at FROM whiteboard_messages WHERE room_id = $1 ORDER BY created_at ASC LIMIT 100', [room]),
      client.query('SELECT id, username, pathname, filename, content_type, size, created_at FROM whiteboard_attachments WHERE room_id = $1 ORDER BY created_at ASC LIMIT 100', [room]),
    ])
    return NextResponse.json({ strokes: strokes.rows, messages: messages.rows, attachments: attachments.rows })
  } finally { client.release() }
}

export async function POST(request: Request) {
  const body = await request.json()
  const room = typeof body.room === 'string' ? body.room : 'main'
  const username = typeof body.username === 'string' ? body.username.trim().slice(0, 40) : ''
  const client = await pool.connect()
  try {
    if (body.type === 'message' && username && typeof body.text === 'string' && body.text.trim()) {
      const result = await client.query('INSERT INTO whiteboard_messages (room_id, username, text) VALUES ($1, $2, $3) RETURNING id, username, text, created_at', [room, username, body.text.trim().slice(0, 500)])
      return NextResponse.json(result.rows[0])
    }
    if (body.type === 'attachment' && username && typeof body.pathname === 'string' && typeof body.filename === 'string') {
      const result = await client.query('INSERT INTO whiteboard_attachments (room_id, username, pathname, filename, content_type, size) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, username, pathname, filename, content_type, size, created_at', [room, username, body.pathname.slice(0, 300), body.filename.slice(0, 160), String(body.contentType || 'application/octet-stream').slice(0, 120), Number(body.size) || 0])
      return NextResponse.json(result.rows[0])
    }
    if (body.type === 'stroke' && username && Array.isArray(body.points)) {
      const result = await client.query('INSERT INTO whiteboard_strokes (room_id, username, points, color, width, erase) VALUES ($1, $2, $3::jsonb, $4, $5, $6) RETURNING id', [room, username, JSON.stringify(body.points), body.color || '#111111', Number(body.width) || 3, Boolean(body.erase)])
      return NextResponse.json(result.rows[0])
    }
    return NextResponse.json({ error: 'Invalid room event' }, { status: 400 })
  } finally { client.release() }
}

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

void NextResponse

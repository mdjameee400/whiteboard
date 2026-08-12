import { NextResponse } from 'next/server'
import { verifyAdminToken } from '@/lib/auth'
import { getDbPool, deleteMessageById } from '@/lib/db'
import { broadcastPusherEvent } from '@/lib/pusher'

function checkAdminAuth(request: Request): boolean {
  const authHeader = request.headers.get('authorization')
  return verifyAdminToken(authHeader || '')
}

export async function GET(request: Request) {
  if (!checkAdminAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const pool = await getDbPool()
  if (pool) {
    try {
      const client = await pool.connect()
      try {
        const [strokes, messages, attachments] = await Promise.all([
          client.query('SELECT id, username, points, color, width, erase, created_at FROM whiteboard_strokes ORDER BY created_at DESC LIMIT 100'),
          client.query('SELECT id, username, text, created_at FROM whiteboard_messages ORDER BY created_at DESC LIMIT 100'),
          client.query('SELECT id, username, pathname, filename, content_type, size, created_at FROM whiteboard_attachments ORDER BY created_at DESC LIMIT 100'),
        ])
        return NextResponse.json({
          strokes: strokes.rows,
          messages: messages.rows,
          attachments: attachments.rows,
        })
      } finally {
        client.release()
      }
    } catch (e) {
      console.error('Error fetching admin messages log:', e)
    }
  }

  return NextResponse.json({ strokes: [], messages: [], attachments: [] })
}

export async function DELETE(request: Request) {
  if (!checkAdminAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const attachment = searchParams.get('attachment')
    const room = searchParams.get('room')
    const body = await request.json().catch(() => ({}))

    const targetId = id || body.id
    const targetAttachmentId = attachment || body.attachment
    const targetRoom = room || body.room

    // 1. Delete individual message by ID
    if (targetId) {
      await deleteMessageById(targetId)
      // Broadcast to all rooms since we don't know which room this message belongs to
      await broadcastPusherEvent('whiteboard-admin', 'message-deleted', { messageId: targetId, timestamp: new Date().toISOString() })
      return NextResponse.json({ message: `Message ${targetId} deleted successfully` })
    }

    // 2. Delete individual attachment by ID
    if (targetAttachmentId) {
      const pool = await getDbPool()
      if (pool) {
        const client = await pool.connect()
        try {
          await client.query('DELETE FROM whiteboard_attachments WHERE id = $1', [targetAttachmentId])
        } finally {
          client.release()
        }
      }
      // Broadcast to all rooms since we don't know which room this attachment belongs to
      await broadcastPusherEvent('whiteboard-admin', 'attachment-deleted', { attachmentId: targetAttachmentId, timestamp: new Date().toISOString() })
      return NextResponse.json({ message: `Attachment ${targetAttachmentId} deleted successfully` })
    }

    // 3. Delete messages/strokes/attachments by room (passcode)
    const pool = await getDbPool()
    if (targetRoom) {
      if (pool) {
        const client = await pool.connect()
        try {
          await Promise.all([
            client.query('DELETE FROM whiteboard_strokes WHERE room_id = $1', [targetRoom]),
            client.query('DELETE FROM whiteboard_messages WHERE room_id = $1', [targetRoom]),
            client.query('DELETE FROM whiteboard_attachments WHERE room_id = $1', [targetRoom]),
          ])
        } finally {
          client.release()
        }
      }
      // Broadcast to the specific room/passcode
      await broadcastPusherEvent(`room-${targetRoom}`, 'clear-event', { room: targetRoom, timestamp: new Date().toISOString() })
      await broadcastPusherEvent(`room-${targetRoom}`, 'chat-cleared', { room: targetRoom, timestamp: new Date().toISOString() })
      return NextResponse.json({ message: `Content cleared for room "${targetRoom}"` })
    }

    // 4. Bulk clear all rooms & site content
    if (pool) {
      const client = await pool.connect()
      try {
        await Promise.all([
          client.query('TRUNCATE TABLE whiteboard_strokes'),
          client.query('TRUNCATE TABLE whiteboard_messages'),
          client.query('TRUNCATE TABLE whiteboard_attachments'),
        ])
      } finally {
        client.release()
      }
    }

    // Broadcast admin-level clear event
    await broadcastPusherEvent('whiteboard-admin', 'clear-event', { timestamp: new Date().toISOString() })
    await broadcastPusherEvent('whiteboard-admin', 'chat-cleared', { timestamp: new Date().toISOString() })

    return NextResponse.json({ message: 'All whiteboard content and live chat history cleared' })
  } catch (err) {
    console.error('Error deleting messages:', err)
    return NextResponse.json({ error: 'Failed to delete message(s)' }, { status: 500 })
  }
}

export const dynamic = 'force-dynamic'

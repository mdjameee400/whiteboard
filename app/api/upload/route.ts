import { put } from '@vercel/blob'
import { NextResponse } from 'next/server'

const MAX_SIZE = 10 * 1024 * 1024
const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'application/pdf'])

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const file = formData.get('file')
    if (!(file instanceof File)) return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    if (!ALLOWED_TYPES.has(file.type)) return NextResponse.json({ error: 'Only images and PDFs are supported' }, { status: 415 })
    if (file.size > MAX_SIZE) return NextResponse.json({ error: 'File must be 10MB or smaller' }, { status: 413 })
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(-120)
    const blob = await put(`whiteboard/${crypto.randomUUID()}-${safeName}`, file, { access: 'private', addRandomSuffix: false })
    return NextResponse.json({ pathname: blob.pathname, filename: file.name, contentType: file.type, size: file.size })
  } catch {
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 })
  }
}

export const runtime = 'nodejs'

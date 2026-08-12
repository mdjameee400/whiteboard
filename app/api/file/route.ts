import { get } from '@vercel/blob'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const pathname = new URL(request.url).searchParams.get('pathname')
  if (!pathname || !pathname.startsWith('whiteboard/')) return NextResponse.json({ error: 'Invalid file' }, { status: 400 })
  try {
    const result = await get(pathname, { access: 'private', ifNoneMatch: request.headers.get('if-none-match') ?? undefined })
    if (!result) return new NextResponse('Not found', { status: 404 })
    if (result.statusCode === 304) return new NextResponse(null, { status: 304, headers: { ETag: result.blob.etag, 'Cache-Control': 'private, no-cache' } })
    return new NextResponse(result.stream, { headers: { 'Content-Type': result.blob.contentType, ETag: result.blob.etag, 'Cache-Control': 'private, no-cache', 'Content-Disposition': 'inline' } })
  } catch { return NextResponse.json({ error: 'Failed to serve file' }, { status: 500 }) }
}

export const runtime = 'nodejs'

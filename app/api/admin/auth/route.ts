import { NextResponse } from 'next/server'
import { checkRateLimit, recordFailedAttempt } from '@/lib/db'
import { validateAdminCredentials, signAdminToken } from '@/lib/auth'

export async function POST(request: Request) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0] || '127.0.0.1'
    const body = await request.json()

    const { id, password } = body || {}
    if (!id || !password) {
      return NextResponse.json({ error: 'Admin ID and password are required' }, { status: 400 })
    }

    // Check rate limit (5 attempts / 10 minutes per IP)
    const rateCheck = await checkRateLimit(ip, 'admin_login', 5, 10 * 60 * 1000)
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: 'Too many failed login attempts. Please try again in 10 minutes.' },
        { status: 429 }
      )
    }

    const isValid = validateAdminCredentials(String(id), String(password))

    if (!isValid) {
      await recordFailedAttempt(ip, 'admin_login')
      return NextResponse.json({ error: 'Invalid admin credentials' }, { status: 401 })
    }

    const token = signAdminToken(String(id).trim())
    return NextResponse.json({ token, message: 'Authentication successful' })
  } catch (err) {
    console.error('Admin auth endpoint error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export const dynamic = 'force-dynamic'

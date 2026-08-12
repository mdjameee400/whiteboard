import { NextResponse } from 'next/server'
import { isPanicLocked, checkRateLimit, recordFailedAttempt, verifyAndIncrementPasscode } from '@/lib/db'
import { hashPasscode } from '@/lib/auth'

export async function POST(request: Request) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0] || '127.0.0.1'

    // 1. System Panic Lock check
    const locked = await isPanicLocked()
    if (locked) {
      return NextResponse.json(
        { success: false, reason: 'locked', error: 'Site is currently locked by administrator.' },
        { status: 403 }
      )
    }

    // 2. Anti-brute-force Rate Limiting (5 attempts / 10 min per IP)
    const rateCheck = await checkRateLimit(ip, 'verify_pin', 5, 10 * 60 * 1000)
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { success: false, reason: 'rate_limited', error: 'Too many failed passcode attempts. Please wait 10 minutes.' },
        { status: 429 }
      )
    }

    const body = await request.json()
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : ''

    if (!passcode) {
      return NextResponse.json({ success: false, reason: 'empty', error: 'Passcode is required' }, { status: 400 })
    }

    const codeHash = hashPasscode(passcode)
    const result = await verifyAndIncrementPasscode(passcode, codeHash)

    if (!result.valid) {
      await recordFailedAttempt(ip, 'verify_pin')
      const errorMessage =
        result.reason === 'expired'
          ? 'Passcode has expired. Please contact the administrator.'
          : 'Incorrect passcode. Access denied.'
      return NextResponse.json({ success: false, reason: result.reason, error: errorMessage }, { status: 401 })
    }

    return NextResponse.json({ success: true, message: 'Passcode verified' })
  } catch (err) {
    console.error('Verify PIN error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

export const dynamic = 'force-dynamic'

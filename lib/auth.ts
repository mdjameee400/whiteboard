import crypto from 'crypto'

const JWT_SECRET = process.env.JWT_SECRET || 'whiteboard-admin-secret-key-2026-gamerz'
const ADMIN_ID = process.env.ADMIN_ID || 'gamerz'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'gamerz'

/**
 * Hashing passcode using SHA-256 for secure DB storage
 */
export function hashPasscode(passcode: string): string {
  return crypto
    .createHash('sha256')
    .update(`salt_passcode_2026_${passcode.trim()}`)
    .digest('hex')
}

/**
 * Base64Url encode helper
 */
function base64UrlEncode(str: string | Buffer): string {
  const base64 = typeof str === 'string' ? Buffer.from(str).toString('base64') : str.toString('base64')
  return base64.replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')
}

/**
 * Base64Url decode helper
 */
function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/')
  while (base64.length % 4) {
    base64 += '='
  }
  return Buffer.from(base64, 'base64').toString('utf8')
}

/**
 * Signs an admin JWT session token
 */
export function signAdminToken(adminId: string): string {
  const header = { alg: 'HS256', typ: 'JWT' }
  const payload = {
    sub: adminId,
    role: 'admin',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 8 * 60 * 60, // 8 hours valid
  }

  const encodedHeader = base64UrlEncode(JSON.stringify(header))
  const encodedPayload = base64UrlEncode(JSON.stringify(payload))
  const tokenData = `${encodedHeader}.${encodedPayload}`

  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(tokenData)
    .digest()
  const encodedSignature = base64UrlEncode(signature)

  return `${tokenData}.${encodedSignature}`
}

/**
 * Verifies an admin JWT Bearer token
 */
export function verifyAdminToken(token: string): boolean {
  if (!token) return false
  const cleanToken = token.startsWith('Bearer ') ? token.slice(7).trim() : token.trim()
  const parts = cleanToken.split('.')
  if (parts.length !== 3) return false

  const [encodedHeader, encodedPayload, encodedSignature] = parts
  const tokenData = `${encodedHeader}.${encodedPayload}`

  const expectedSignature = base64UrlEncode(
    crypto.createHmac('sha256', JWT_SECRET).update(tokenData).digest()
  )

  if (encodedSignature !== expectedSignature) return false

  try {
    const payload = JSON.parse(base64UrlDecode(encodedPayload))
    const now = Math.floor(Date.now() / 1000)
    if (payload.exp && payload.exp < now) {
      return false
    }
    return payload.role === 'admin'
  } catch {
    return false
  }
}

/**
 * Validates admin credentials against environment variables or default gamerz/gamerz
 */
export function validateAdminCredentials(idInput: string, passwordInput: string): boolean {
  return idInput.trim() === ADMIN_ID && passwordInput.trim() === ADMIN_PASSWORD
}

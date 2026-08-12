import { Pool } from 'pg'

const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL })
  : null

let tablesInitialized = false

// In-memory fallback if PostgreSQL is not configured
interface InMemPasscode {
  id: number
  code_hash: string
  raw_display: string
  status: 'active' | 'expired' | 'revoked'
  created_at: string
  expires_at: string | null
  usage_count: number
}

const memoryPasscodes: InMemPasscode[] = [
  {
    id: 1,
    code_hash: '289_default_hash', // Default fallback passkey for initial setup
    raw_display: '289',
    status: 'active',
    created_at: new Date().toISOString(),
    expires_at: null,
    usage_count: 0,
  },
]

let memoryPanicLocked = false
const memoryRateLimits = new Map<string, { attempts: number; lastAttempt: number }>()

export async function initDb() {
  if (tablesInitialized || !pool) return
  try {
    const client = await pool.connect()
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS whiteboard_passcodes (
          id SERIAL PRIMARY KEY,
          code_hash TEXT NOT NULL,
          raw_display TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'active',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          expires_at TIMESTAMPTZ,
          usage_count INT NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS whiteboard_system_config (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS whiteboard_rate_limit (
          ip TEXT NOT NULL,
          action TEXT NOT NULL,
          attempts INT NOT NULL DEFAULT 1,
          last_attempt TIMESTAMPTZ DEFAULT NOW(),
          PRIMARY KEY (ip, action)
        );

        CREATE TABLE IF NOT EXISTS whiteboard_messages (
          id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
          room_id TEXT NOT NULL DEFAULT 'main',
          username TEXT NOT NULL,
          text TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS whiteboard_strokes (
          id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
          room_id TEXT NOT NULL DEFAULT 'main',
          username TEXT NOT NULL,
          points JSONB NOT NULL,
          color TEXT NOT NULL,
          width INT NOT NULL,
          erase BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS whiteboard_attachments (
          id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
          room_id TEXT NOT NULL DEFAULT 'main',
          username TEXT NOT NULL,
          pathname TEXT NOT NULL,
          filename TEXT NOT NULL,
          content_type TEXT NOT NULL,
          size INT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_messages_room_created ON whiteboard_messages(room_id, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_strokes_room_created ON whiteboard_strokes(room_id, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_attachments_room_created ON whiteboard_attachments(room_id, created_at DESC);

        INSERT INTO whiteboard_system_config (key, value)
        VALUES ('panic_lock', 'false')
        ON CONFLICT (key) DO NOTHING;
      `)
      tablesInitialized = true
    } finally {
      client.release()
    }
  } catch (err) {
    console.error('Failed to auto-initialize DB tables, using fallback storage:', err)
  }
}

export async function getDbPool() {
  await initDb()
  return pool
}

// Passcode helper functions
export async function getPasscodes() {
  const p = await getDbPool()
  if (p) {
    try {
      const res = await p.query(
        `SELECT id, code_hash, raw_display, status, created_at, expires_at, usage_count 
         FROM whiteboard_passcodes ORDER BY created_at DESC`
      )
      // Check and update expired passcodes dynamically
      const now = new Date()
      const passcodes = res.rows.map((row) => {
        if (row.status === 'active' && row.expires_at && new Date(row.expires_at) < now) {
          row.status = 'expired'
        }
        return row
      })
      return passcodes
    } catch (e) {
      console.error('Error fetching passcodes from DB:', e)
    }
  }

  // Fallback
  const now = new Date()
  return memoryPasscodes.map((p) => {
    if (p.status === 'active' && p.expires_at && new Date(p.expires_at) < now) {
      p.status = 'expired'
    }
    return p
  })
}

export async function createPasscode(rawDisplay: string, codeHash: string, expiresAt: string | null) {
  const p = await getDbPool()
  if (p) {
    try {
      const res = await p.query(
        `INSERT INTO whiteboard_passcodes (code_hash, raw_display, status, expires_at)
         VALUES ($1, $2, 'active', $3)
         RETURNING id, code_hash, raw_display, status, created_at, expires_at, usage_count`,
        [codeHash, rawDisplay, expiresAt]
      )
      return res.rows[0]
    } catch (e) {
      console.error('Error creating passcode in DB:', e)
    }
  }

  const newPass: InMemPasscode = {
    id: Date.now(),
    code_hash: codeHash,
    raw_display: rawDisplay,
    status: 'active',
    created_at: new Date().toISOString(),
    expires_at: expiresAt,
    usage_count: 0,
  }
  memoryPasscodes.unshift(newPass)
  return newPass
}

export async function verifyAndIncrementPasscode(rawPin: string, codeHash: string) {
  const p = await getDbPool()
  if (p) {
    try {
      // Check active non-expired passcode matching hash or raw pin
      const res = await p.query(
        `SELECT id, status, expires_at FROM whiteboard_passcodes 
         WHERE (code_hash = $1 OR raw_display = $2) AND status = 'active'`,
        [codeHash, rawPin]
      )

      if (res.rows.length === 0) return { valid: false, reason: 'invalid' }

      const pass = res.rows[0]
      if (pass.expires_at && new Date(pass.expires_at) < new Date()) {
        await p.query(`UPDATE whiteboard_passcodes SET status = 'expired' WHERE id = $1`, [pass.id])
        return { valid: false, reason: 'expired' }
      }

      await p.query(`UPDATE whiteboard_passcodes SET usage_count = usage_count + 1 WHERE id = $1`, [pass.id])
      return { valid: true }
    } catch (e) {
      console.error('DB verify error:', e)
    }
  }

  // Fallback memory check
  const found = memoryPasscodes.find((p) => (p.code_hash === codeHash || p.raw_display === rawPin) && p.status === 'active')
  if (!found) return { valid: false, reason: 'invalid' }
  if (found.expires_at && new Date(found.expires_at) < new Date()) {
    found.status = 'expired'
    return { valid: false, reason: 'expired' }
  }
  found.usage_count += 1
  return { valid: true }
}

export async function revokePasscode(id: number) {
  const p = await getDbPool()
  if (p) {
    try {
      await p.query(`UPDATE whiteboard_passcodes SET status = 'revoked' WHERE id = $1`, [id])
      return true
    } catch (e) {
      console.error('Error revoking passcode:', e)
    }
  }

  const found = memoryPasscodes.find((p) => p.id === id)
  if (found) {
    found.status = 'revoked'
    return true
  }
  return false
}

export async function deletePasscodePermanently(id: number) {
  const p = await getDbPool()
  if (p) {
    try {
      await p.query(`DELETE FROM whiteboard_passcodes WHERE id = $1`, [id])
      return true
    } catch (e) {
      console.error('Error deleting passcode permanently:', e)
    }
  }

  const idx = memoryPasscodes.findIndex((p) => p.id === id)
  if (idx !== -1) {
    memoryPasscodes.splice(idx, 1)
    return true
  }
  return false
}

export async function deleteMessageById(id: string | number) {
  const p = await getDbPool()
  if (p) {
    try {
      const res = await p.query(`DELETE FROM whiteboard_messages WHERE id = $1`, [id])
      return (res.rowCount ?? 0) > 0
    } catch (e) {
      console.error('Error deleting message by ID:', e)
    }
  }
  return true
}

export async function revokeAllPasscodes() {
  const p = await getDbPool()
  if (p) {
    try {
      await p.query(`UPDATE whiteboard_passcodes SET status = 'revoked' WHERE status = 'active'`)
    } catch (e) {
      console.error('Error revoking all passcodes:', e)
    }
  }
  memoryPasscodes.forEach((p) => {
    if (p.status === 'active') p.status = 'revoked'
  })
}

// System Config / Panic Lock
export async function isPanicLocked(): Promise<boolean> {
  const p = await getDbPool()
  if (p) {
    try {
      const res = await p.query(`SELECT value FROM whiteboard_system_config WHERE key = 'panic_lock'`)
      if (res.rows.length > 0) return res.rows[0].value === 'true'
    } catch (e) {
      console.error('Error reading panic lock state:', e)
    }
  }
  return memoryPanicLocked
}

export async function setPanicLock(locked: boolean) {
  const p = await getDbPool()
  if (p) {
    try {
      await p.query(
        `INSERT INTO whiteboard_system_config (key, value, updated_at)
         VALUES ('panic_lock', $1, NOW())
         ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = NOW()`,
        [locked ? 'true' : 'false']
      )
    } catch (e) {
      console.error('Error setting panic lock state:', e)
    }
  }
  memoryPanicLocked = locked
}

// Rate Limiting (5 attempts per 10 minutes)
export async function checkRateLimit(ip: string, action: string, maxAttempts = 5, windowMs = 10 * 60 * 1000): Promise<{ allowed: boolean; remaining: number }> {
  const key = `${ip}:${action}`
  const now = Date.now()
  const p = await getDbPool()

  if (p) {
    try {
      const res = await p.query(`SELECT attempts, last_attempt FROM whiteboard_rate_limit WHERE ip = $1 AND action = $2`, [ip, action])
      if (res.rows.length === 0) {
        return { allowed: true, remaining: maxAttempts }
      }

      const { attempts, last_attempt } = res.rows[0]
      const timePassed = now - new Date(last_attempt).getTime()

      if (timePassed > windowMs) {
        // Reset window
        await p.query(`DELETE FROM whiteboard_rate_limit WHERE ip = $1 AND action = $2`, [ip, action])
        return { allowed: true, remaining: maxAttempts }
      }

      if (attempts >= maxAttempts) {
        return { allowed: false, remaining: 0 }
      }

      return { allowed: true, remaining: maxAttempts - attempts }
    } catch (e) {
      console.error('Rate limit check error:', e)
    }
  }

  // Memory fallback
  const record = memoryRateLimits.get(key)
  if (!record || now - record.lastAttempt > windowMs) {
    return { allowed: true, remaining: maxAttempts }
  }
  if (record.attempts >= maxAttempts) {
    return { allowed: false, remaining: 0 }
  }
  return { allowed: true, remaining: maxAttempts - record.attempts }
}

export async function recordFailedAttempt(ip: string, action: string) {
  const key = `${ip}:${action}`
  const now = Date.now()
  const p = await getDbPool()

  if (p) {
    try {
      await p.query(
        `INSERT INTO whiteboard_rate_limit (ip, action, attempts, last_attempt)
         VALUES ($1, $2, 1, NOW())
         ON CONFLICT (ip, action) DO UPDATE SET 
           attempts = whiteboard_rate_limit.attempts + 1,
           last_attempt = NOW()`,
        [ip, action]
      )
      return
    } catch (e) {
      console.error('Failed attempt recording error:', e)
    }
  }

  const record = memoryRateLimits.get(key)
  if (!record || now - record.lastAttempt > 10 * 60 * 1000) {
    memoryRateLimits.set(key, { attempts: 1, lastAttempt: now })
  } else {
    record.attempts += 1
    record.lastAttempt = now
  }
}

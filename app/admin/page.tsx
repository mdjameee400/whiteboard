'use client'

import { useState, useEffect, FormEvent } from 'react'
import {
  Shield,
  Key,
  MessageSquare,
  AlertTriangle,
  RefreshCw,
  Plus,
  Trash2,
  Lock,
  Unlock,
  LogOut,
  Clock,
  Activity,
  Users,
  CheckCircle2,
  XCircle,
  FileText,
  Filter,
} from 'lucide-react'

interface PasscodeItem {
  id: number
  raw_display: string
  status: 'active' | 'expired' | 'revoked'
  created_at: string
  expires_at: string | null
  usage_count: number
}

interface MessageItem {
  id: string
  username: string
  text: string
  created_at: string
}

interface StrokeItem {
  id: string
  username: string
  color: string
  width: number
  created_at: string
}

interface AttachmentItem {
  id: string
  username: string
  pathname: string
  filename: string
  content_type: string
  size: number
  created_at: string
}

export default function AdminPage() {
  const [token, setToken] = useState<string | null>(null)
  const [adminIdInput, setAdminIdInput] = useState('')
  const [passwordInput, setPasswordInput] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)

  // Dashboard state
  const [activeTab, setActiveTab] = useState<'passcodes' | 'monitoring' | 'security'>('passcodes')
  const [passcodes, setPasscodes] = useState<PasscodeItem[]>([])
  const [messages, setMessages] = useState<MessageItem[]>([])
  const [strokes, setStrokes] = useState<StrokeItem[]>([])
  const [attachments, setAttachments] = useState<AttachmentItem[]>([])
  const [panicLocked, setPanicLocked] = useState(false)
  const [loadingData, setLoadingData] = useState(false)

  // Selection state for granular batch operations
  const [selectedPasscodeIds, setSelectedPasscodeIds] = useState<number[]>([])

  // Passcode creation form
  const [newPasscode, setNewPasscode] = useState('')
  const [newTtl, setNewTtl] = useState<'never' | '1h' | '24h'>('never')
  const [createError, setCreateError] = useState('')

  // Granular deletion form inputs in Emergency tab
  const [targetRoomInput, setTargetRoomInput] = useState('main')
  const [targetMsgIdInput, setTargetMsgIdInput] = useState('')

  // Toast status
  const [statusMessage, setStatusMessage] = useState('')

  // Check stored token on load
  useEffect(() => {
    const savedToken = localStorage.getItem('whiteboard_admin_token')
    if (savedToken) {
      setToken(savedToken)
    }
  }, [])

  // Auto fetch dashboard data when logged in
  useEffect(() => {
    if (token) {
      fetchDashboardData()
      const interval = setInterval(fetchDashboardData, 3000)
      return () => clearInterval(interval)
    }
  }, [token])

  const fetchDashboardData = async () => {
    if (!token) return
    setLoadingData(true)
    try {
      const headers = { Authorization: `Bearer ${token}` }

      const [passRes, msgRes, panicRes] = await Promise.all([
        fetch('/api/admin/passcodes', { headers }),
        fetch('/api/admin/messages', { headers }),
        fetch('/api/admin/panic', { headers }),
      ])

      if (passRes.status === 401 || msgRes.status === 401 || panicRes.status === 401) {
        handleLogout()
        setLoginError('Session expired. Please log in again.')
        return
      }

      if (passRes.ok) {
        const passData = await passRes.json()
        setPasscodes(passData.passcodes || [])
      }

      if (msgRes.ok) {
        const msgData = await msgRes.json()
        setMessages(msgData.messages || [])
        setStrokes(msgData.strokes || [])
        setAttachments(msgData.attachments || [])
      }

      if (panicRes.ok) {
        const panicData = await panicRes.json()
        setPanicLocked(panicData.panicLocked || false)
      }
    } catch (err) {
      console.error('Error fetching admin data:', err)
    } finally {
      setLoadingData(false)
    }
  }

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    setLoginError('')
    setLoginLoading(true)

    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: adminIdInput, password: passwordInput }),
      })

      const data = await res.json()

      if (!res.ok) {
        setLoginError(data.error || 'Login failed. Please verify credentials.')
        return
      }

      if (data.token) {
        localStorage.setItem('whiteboard_admin_token', data.token)
        setToken(data.token)
        setAdminIdInput('')
        setPasswordInput('')
      }
    } catch {
      setLoginError('Connection error. Please try again.')
    } finally {
      setLoginLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('whiteboard_admin_token')
    setToken(null)
  }

  const handleCreatePasscode = async (e: FormEvent) => {
    e.preventDefault()
    setCreateError('')
    if (!token) return

    try {
      const res = await fetch('/api/admin/passcodes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ passcode: newPasscode, ttl: newTtl }),
      })

      const data = await res.json()
      if (!res.ok) {
        setCreateError(data.error || 'Failed to create passcode')
        return
      }

      setNewPasscode('')
      showToast('New passcode issued successfully')
      fetchDashboardData()
    } catch {
      setCreateError('Error creating passcode')
    }
  }

  const handleRevokePasscode = async (id: number) => {
    if (!token) return
    if (!confirm('Are you sure you want to revoke this passcode? Any active users under this code will be disconnected.')) {
      return
    }

    try {
      const res = await fetch(`/api/admin/passcodes?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })

      if (res.ok) {
        showToast('Passcode revoked and session disconnect broadcasted')
        fetchDashboardData()
      }
    } catch {
      alert('Failed to revoke passcode')
    }
  }

  const handleDeletePasscodePermanently = async (id: number) => {
    if (!token) return
    if (!confirm('Permanently delete this passcode from database history?')) return

    try {
      const res = await fetch(`/api/admin/passcodes?id=${id}&permanent=true`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })

      if (res.ok) {
        showToast('Passcode permanently deleted')
        setSelectedPasscodeIds((prev) => prev.filter((pId) => pId !== id))
        fetchDashboardData()
      }
    } catch {
      alert('Failed to delete passcode')
    }
  }

  const handleBatchDeletePasscodes = async (permanent = false) => {
    if (!token || selectedPasscodeIds.length === 0) return
    const actionText = permanent ? 'permanently delete' : 'revoke'
    if (!confirm(`Are you sure you want to ${actionText} ${selectedPasscodeIds.length} selected passcode(s)?`)) return

    try {
      const res = await fetch('/api/admin/passcodes', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ids: selectedPasscodeIds, permanent }),
      })

      if (res.ok) {
        showToast(`Selected passcodes ${permanent ? 'permanently deleted' : 'revoked'}`)
        setSelectedPasscodeIds([])
        fetchDashboardData()
      }
    } catch {
      alert('Failed batch operation on passcodes')
    }
  }

  const handleDeleteSingleMessage = async (msgId: string) => {
    if (!token) return
    if (!confirm('Delete this specific chat message?')) return

    try {
      const res = await fetch(`/api/admin/messages?id=${encodeURIComponent(msgId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })

      if (res.ok) {
        showToast('Chat message deleted successfully')
        fetchDashboardData()
      }
    } catch {
      alert('Failed to delete message')
    }
  }

  const handleDeleteAttachment = async (attachmentId: string) => {
    if (!token) return
    if (!confirm('Delete this attachment permanently?')) return

    try {
      const res = await fetch(`/api/admin/messages?attachment=${encodeURIComponent(attachmentId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })

      if (res.ok) {
        showToast('Attachment deleted successfully')
        fetchDashboardData()
      }
    } catch {
      alert('Failed to delete attachment')
    }
  }

  const handleClearRoomContent = async (roomName: string) => {
    if (!token || !roomName.trim()) return
    if (!confirm(`Clear all chat messages and whiteboard drawings specifically for room "${roomName}"?`)) return

    try {
      const res = await fetch(`/api/admin/messages?room=${encodeURIComponent(roomName.trim())}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })

      if (res.ok) {
        showToast(`Cleared room content for "${roomName}"`)
        fetchDashboardData()
      }
    } catch {
      alert('Failed to clear room content')
    }
  }

  const handleClearAllData = async () => {
    if (!token) return
    if (!confirm('DANGER: Wipe all whiteboard drawings and chat history for ALL users across the entire site? This action cannot be undone.')) {
      return
    }

    try {
      const res = await fetch('/api/admin/messages', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })

      if (res.ok) {
        showToast('All whiteboard strokes & live chat history cleared')
        fetchDashboardData()
      }
    } catch {
      alert('Failed to clear site data')
    }
  }

  const handleTogglePanic = async () => {
    if (!token) return
    const targetState = !panicLocked
    const actionName = targetState ? 'ENABLE PANIC LOCK (Revokes all passcodes & locks site)' : 'DISABLE PANIC LOCK'

    if (!confirm(`Are you sure you want to ${actionName}?`)) return

    try {
      const res = await fetch('/api/admin/panic', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ lock: targetState }),
      })

      const data = await res.json()
      if (res.ok) {
        setPanicLocked(data.panicLocked)
        showToast(targetState ? 'PANIC LOCK ENABLED: All passcodes revoked' : 'PANIC LOCK DISABLED')
        fetchDashboardData()
      }
    } catch {
      alert('Failed to toggle panic lock')
    }
  }

  const showToast = (msg: string) => {
    setStatusMessage(msg)
    setTimeout(() => setStatusMessage(''), 4000)
  }

  const generateRandomCode = () => {
    setNewPasscode(Math.floor(100000 + Math.random() * 900000).toString())
  }

  const toggleSelectPasscode = (id: number) => {
    setSelectedPasscodeIds((prev) =>
      prev.includes(id) ? prev.filter((pId) => pId !== id) : [...prev, id]
    )
  }

  const toggleSelectAllPasscodes = () => {
    if (selectedPasscodeIds.length === passcodes.length) {
      setSelectedPasscodeIds([])
    } else {
      setSelectedPasscodeIds(passcodes.map((p) => p.id))
    }
  }

  // --- UNAUTHENTICATED: LOGIN SCREEN ---
  if (!token) {
    return (
      <main className="min-h-screen bg-[#111111] text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#181818]/90 border border-white/10 backdrop-blur-xl rounded-2xl p-8 shadow-2xl">
          <div className="flex flex-col items-center text-center mb-8">
            <div className="w-14 h-14 bg-white/5 border border-white/10 rounded-full flex items-center justify-center mb-3 text-white">
              <Shield size={28} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">ADMIN PORTAL</h1>
            <p className="text-sm text-neutral-400 mt-1">Whiteboard Security & Access Control</p>
          </div>

          {loginError && (
            <div className="mb-6 p-3 bg-red-950/40 border border-red-500/30 rounded-lg flex items-center gap-3 text-red-200 text-sm">
              <AlertTriangle size={18} className="shrink-0 text-red-400" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2">
                Admin ID
              </label>
              <input
                type="text"
                value={adminIdInput}
                onChange={(e) => setAdminIdInput(e.target.value)}
                placeholder="Enter Admin ID"
                required
                className="w-full bg-[#222222] border border-white/10 rounded-xl px-4 py-3 text-white placeholder-neutral-500 focus:outline-none focus:border-white/40 text-sm transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2">
                Password
              </label>
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••••••"
                required
                className="w-full bg-[#222222] border border-white/10 rounded-xl px-4 py-3 text-white placeholder-neutral-500 focus:outline-none focus:border-white/40 text-sm transition"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full bg-white text-black font-semibold py-3 rounded-xl hover:bg-neutral-200 transition duration-200 flex items-center justify-center gap-2 text-sm disabled:opacity-50 mt-2"
            >
              {loginLoading ? <RefreshCw className="animate-spin" size={18} /> : <Lock size={18} />}
              AUTHENTICATE ADMIN
            </button>
          </form>
        </div>
      </main>
    )
  }

  // --- AUTHENTICATED: DASHBOARD ---
  return (
    <div className="min-h-screen bg-[#0d0d0d] text-neutral-200 flex flex-col font-sans">
      {/* Top Navbar */}
      <header className="border-b border-white/10 bg-[#141414] px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Shield className="text-white" size={24} />
          <span className="font-bold tracking-widest text-lg text-white">WHITEBOARD ADMIN</span>
          {panicLocked && (
            <span className="bg-red-500/20 text-red-400 text-xs px-2.5 py-1 rounded-full font-medium border border-red-500/30 flex items-center gap-1.5 animate-pulse">
              <Lock size={12} /> SYSTEM LOCKED
            </span>
          )}
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={fetchDashboardData}
            disabled={loadingData}
            className="p-2 text-neutral-400 hover:text-white rounded-lg transition"
            title="Refresh Data"
          >
            <RefreshCw size={18} className={loadingData ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-xs bg-white/5 border border-white/10 hover:bg-white/10 px-3.5 py-2 rounded-xl text-neutral-300 hover:text-white transition"
          >
            <LogOut size={14} /> LOGOUT
          </button>
        </div>
      </header>

      {/* Toast Notification */}
      {statusMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-white text-black px-4 py-3 rounded-xl font-medium shadow-2xl flex items-center gap-3 text-sm animate-bounce">
          <CheckCircle2 size={18} className="text-green-600" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 flex flex-col gap-6">
        {/* Navigation Tabs */}
        <div className="flex border-b border-white/10 gap-2">
          <button
            onClick={() => setActiveTab('passcodes')}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition ${
              activeTab === 'passcodes'
                ? 'border-white text-white'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Key size={16} /> PASSCODE MANAGEMENT
          </button>
          <button
            onClick={() => setActiveTab('monitoring')}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition ${
              activeTab === 'monitoring'
                ? 'border-white text-white'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <MessageSquare size={16} /> LIVE SUPERVISION & AUDIT
          </button>
          <button
            onClick={() => setActiveTab('security')}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition ${
              activeTab === 'security'
                ? 'border-white text-white'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <AlertTriangle size={16} /> EMERGENCY CONTROLS
          </button>
        </div>

        {/* --- TAB 1: PASSCODE MANAGEMENT --- */}
        {activeTab === 'passcodes' && (
          <div className="space-y-6">
            {/* Create Passcode Card */}
            <div className="bg-[#151515] border border-white/10 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <Plus size={18} /> Generate Dynamic Passcode
              </h2>

              {createError && (
                <div className="mb-4 p-3 bg-red-950/40 border border-red-500/30 rounded-lg text-red-200 text-sm">
                  {createError}
                </div>
              )}

              <form onSubmit={handleCreatePasscode} className="flex flex-wrap gap-4 items-end">
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-xs font-semibold text-neutral-400 uppercase mb-2">
                    Passcode Value
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newPasscode}
                      onChange={(e) => setNewPasscode(e.target.value)}
                      placeholder="e.g. 123456"
                      className="w-full bg-[#202020] border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-neutral-500 focus:outline-none focus:border-white/40 text-sm"
                    />
                    <button
                      type="button"
                      onClick={generateRandomCode}
                      className="px-3 py-2 bg-white/5 border border-white/10 hover:bg-white/10 rounded-xl text-xs font-mono text-neutral-300 transition"
                      title="Auto generate 6-digit code"
                    >
                      RANDOM
                    </button>
                  </div>
                </div>

                <div className="w-48">
                  <label className="block text-xs font-semibold text-neutral-400 uppercase mb-2">
                    TTL Expiration
                  </label>
                  <select
                    value={newTtl}
                    onChange={(e) => setNewTtl(e.target.value as 'never' | '1h' | '24h')}
                    className="w-full bg-[#202020] border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-white/40 text-sm"
                  >
                    <option value="never">Never (No expiry)</option>
                    <option value="1h">1 Hour TTL</option>
                    <option value="24h">24 Hours TTL</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="bg-white text-black font-semibold px-6 py-2.5 rounded-xl hover:bg-neutral-200 text-sm transition"
                >
                  CREATE PASSCODE
                </button>
              </form>
            </div>

            {/* Passcodes List Table */}
            <div className="bg-[#151515] border border-white/10 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <h2 className="font-bold text-white">Active & Revoked Passcodes ({passcodes.length})</h2>
                  {selectedPasscodeIds.length > 0 && (
                    <span className="text-xs bg-white/10 px-2.5 py-1 rounded-full text-neutral-300">
                      {selectedPasscodeIds.length} selected
                    </span>
                  )}
                </div>

                {/* Granular Batch Action Buttons */}
                {selectedPasscodeIds.length > 0 && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleBatchDeletePasscodes(false)}
                      className="text-xs bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500/20 px-3 py-1.5 rounded-lg transition"
                    >
                      REVOKE SELECTED
                    </button>
                    <button
                      onClick={() => handleBatchDeletePasscodes(true)}
                      className="text-xs bg-red-600/20 border border-red-500/30 text-red-400 hover:bg-red-600/30 px-3 py-1.5 rounded-lg transition flex items-center gap-1"
                    >
                      <Trash2 size={12} /> DELETE SELECTED
                    </button>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-neutral-300">
                  <thead className="bg-[#1c1c1c] text-xs font-semibold text-neutral-400 uppercase tracking-wider border-b border-white/10">
                    <tr>
                      <th className="px-4 py-3.5 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={passcodes.length > 0 && selectedPasscodeIds.length === passcodes.length}
                          onChange={toggleSelectAllPasscodes}
                          className="rounded accent-white cursor-pointer"
                        />
                      </th>
                      <th className="px-6 py-3.5">Passcode</th>
                      <th className="px-6 py-3.5">Status</th>
                      <th className="px-6 py-3.5">Created</th>
                      <th className="px-6 py-3.5">Expires</th>
                      <th className="px-6 py-3.5">Usage Count</th>
                      <th className="px-6 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {passcodes.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-6 py-8 text-center text-neutral-500">
                          No passcodes found. Generate a passcode above to allow user access.
                        </td>
                      </tr>
                    ) : (
                      passcodes.map((item) => {
                        const isSelected = selectedPasscodeIds.includes(item.id)
                        return (
                          <tr key={item.id} className={`hover:bg-white/[0.02] transition ${isSelected ? 'bg-white/[0.04]' : ''}`}>
                            <td className="px-4 py-4 text-center">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleSelectPasscode(item.id)}
                                className="rounded accent-white cursor-pointer"
                              />
                            </td>
                            <td className="px-6 py-4 font-mono font-bold text-white text-base">
                              {item.raw_display}
                            </td>
                            <td className="px-6 py-4">
                              {item.status === 'active' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                  <CheckCircle2 size={12} /> Active
                                </span>
                              )}
                              {item.status === 'expired' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                  <Clock size={12} /> Expired
                                </span>
                              )}
                              {item.status === 'revoked' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/20">
                                  <XCircle size={12} /> Revoked
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-xs text-neutral-400">
                              {new Date(item.created_at).toLocaleString()}
                            </td>
                            <td className="px-6 py-4 text-xs text-neutral-400">
                              {item.expires_at ? new Date(item.expires_at).toLocaleString() : 'Never'}
                            </td>
                            <td className="px-6 py-4 font-mono text-neutral-300">{item.usage_count} joins</td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                {item.status === 'active' && (
                                  <button
                                    onClick={() => handleRevokePasscode(item.id)}
                                    className="text-xs bg-amber-500/10 border border-amber-500/20 hover:bg-amber-500/20 text-amber-400 px-3 py-1.5 rounded-lg transition"
                                  >
                                    REVOKE
                                  </button>
                                )}
                                <button
                                  onClick={() => handleDeletePasscodePermanently(item.id)}
                                  className="text-xs bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 px-2.5 py-1.5 rounded-lg transition flex items-center gap-1"
                                  title="Delete passcode permanently"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* --- TAB 2: LIVE SUPERVISION & AUDIT --- */}
        {activeTab === 'monitoring' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Live Chat Supervision Stream with Granular Message Deletion */}
            <div className="bg-[#151515] border border-white/10 rounded-2xl p-6 flex flex-col h-[520px]">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <MessageSquare size={18} /> Live Chat Stream ({messages.length})
                </h2>
                <span className="text-xs text-neutral-500">Hover message to delete</span>
              </div>

              <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-neutral-500 text-sm">
                    <FileText size={32} className="mb-2 opacity-50" />
                    <span>No live chat messages recorded</span>
                  </div>
                ) : (
                  messages.map((m) => (
                    <div key={m.id || m.created_at} className="group bg-[#1c1c1c] border border-white/5 p-3 rounded-xl hover:border-white/20 transition relative">
                      <div className="flex items-center justify-between text-xs text-neutral-400 mb-1">
                        <span className="font-bold text-white">{m.username}</span>
                        <div className="flex items-center gap-2">
                          <span>{new Date(m.created_at).toLocaleTimeString()}</span>
                          <button
                            onClick={() => handleDeleteSingleMessage(m.id)}
                            className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 p-1 rounded transition"
                            title="Delete this message"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-neutral-200 pr-6">{m.text}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Live Whiteboard Stroke Activity */}
            <div className="bg-[#151515] border border-white/10 rounded-2xl p-6 flex flex-col h-[520px]">
              <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <Activity size={18} /> Canvas Activity Log ({strokes.length})
              </h2>

              <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                {strokes.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-neutral-500 text-sm">
                    <Users size={32} className="mb-2 opacity-50" />
                    <span>No recent drawing activity</span>
                  </div>
                ) : (
                  strokes.map((s, idx) => (
                    <div key={s.id || idx} className="bg-[#1c1c1c] border border-white/5 p-3 rounded-xl flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-white">{s.username || 'Anonymous'}</span> drawn stroke
                        <span className="text-neutral-500 ml-2">({s.width}px)</span>
                      </div>
                      <span className="text-neutral-500">{new Date(s.created_at).toLocaleTimeString()}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Uploaded Files & Attachments */}
            <div className="bg-[#151515] border border-white/10 rounded-2xl p-6 flex flex-col h-[520px]">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <FileText size={18} /> Files & Images ({attachments.length})
                </h2>
                <span className="text-xs text-neutral-500">Hover to delete</span>
              </div>

              <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                {attachments.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-neutral-500 text-sm">
                    <FileText size={32} className="mb-2 opacity-50" />
                    <span>No files uploaded</span>
                  </div>
                ) : (
                  attachments.map((att) => (
                    <div key={att.id} className="group bg-[#1c1c1c] border border-white/5 p-3 rounded-xl hover:border-white/20 transition">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex-1 min-w-0">
                          <span className="font-bold text-white text-xs block">{att.username}</span>
                          <span className="text-xs text-neutral-400 truncate">{att.filename}</span>
                        </div>
                        <button
                          onClick={() => handleDeleteAttachment(att.id)}
                          className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 p-1 rounded transition flex-shrink-0 ml-2"
                          title="Delete this file"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-neutral-500">
                        <span>{(att.size / 1024).toFixed(1)} KB</span>
                        <span>•</span>
                        <span>{new Date(att.created_at).toLocaleTimeString()}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* --- TAB 3: SECURITY CONTROLS & GRANULAR DELETION --- */}
        {activeTab === 'security' && (
          <div className="space-y-6">
            {/* Panic Lock Site Control */}
            <div className="bg-[#151515] border border-white/10 rounded-2xl p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    {panicLocked ? <Lock className="text-red-400" size={20} /> : <Unlock className="text-green-400" size={20} />}
                    Panic Site Lock Mode
                  </h2>
                  <p className="text-sm text-neutral-400 mt-1 max-w-2xl">
                    Activating Panic Lock immediately revokes all active user passcodes and locks access to the entire main whiteboard interface (<code className="text-white">/</code>) for all users.
                  </p>
                </div>

                <button
                  onClick={handleTogglePanic}
                  className={`font-bold px-6 py-3 rounded-xl transition text-sm flex items-center gap-2 ${
                    panicLocked
                      ? 'bg-emerald-500 text-black hover:bg-emerald-400'
                      : 'bg-red-600 text-white hover:bg-red-500 shadow-lg shadow-red-600/30'
                  }`}
                >
                  {panicLocked ? <Unlock size={18} /> : <Lock size={18} />}
                  {panicLocked ? 'UNLOCK SITE ACCESS' : 'EMERGENCY PANIC LOCK'}
                </button>
              </div>
            </div>

            {/* Granular Emergency Controls Card */}
            <div className="bg-[#151515] border border-white/10 rounded-2xl p-6 space-y-6">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Filter className="text-amber-400" size={20} /> Targeted / Granular Deletion Controls
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* 1. Clear Specific Room Data */}
                <div className="bg-[#1c1c1c] border border-white/5 rounded-xl p-4 space-y-3">
                  <h3 className="text-sm font-bold text-white">Clear Room Content</h3>
                  <p className="text-xs text-neutral-400">Clear chat and drawing strokes for a specific room without affecting other rooms.</p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={targetRoomInput}
                      onChange={(e) => setTargetRoomInput(e.target.value)}
                      placeholder="Room ID (e.g. main)"
                      className="flex-1 bg-[#242424] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                    />
                    <button
                      onClick={() => handleClearRoomContent(targetRoomInput)}
                      className="bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500/20 px-3 py-2 rounded-lg text-xs font-semibold transition"
                    >
                      CLEAR ROOM
                    </button>
                  </div>
                </div>

                {/* 2. Delete Single Chat Message by ID */}
                <div className="bg-[#1c1c1c] border border-white/5 rounded-xl p-4 space-y-3">
                  <h3 className="text-sm font-bold text-white">Delete Chat Message by ID</h3>
                  <p className="text-xs text-neutral-400">Purge an individual message by entering its specific Database message ID.</p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={targetMsgIdInput}
                      onChange={(e) => setTargetMsgIdInput(e.target.value)}
                      placeholder="Message ID"
                      className="flex-1 bg-[#242424] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                    />
                    <button
                      onClick={() => {
                        if (targetMsgIdInput.trim()) {
                          handleDeleteSingleMessage(targetMsgIdInput.trim())
                          setTargetMsgIdInput('')
                        }
                      }}
                      className="bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 px-3 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-1"
                    >
                      <Trash2 size={12} /> DELETE MSG
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Global Site Data Wipe */}
            <div className="bg-[#151515] border border-white/10 rounded-2xl p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Trash2 className="text-red-400" size={20} /> Global Site Wipe (Clear All Data)
                  </h2>
                  <p className="text-sm text-neutral-400 mt-1 max-w-2xl">
                    Instantly wipes all canvas drawing strokes, uploaded files, and live chat history for all connected users across the entire site.
                  </p>
                </div>

                <button
                  onClick={handleClearAllData}
                  className="bg-white/5 border border-red-500/30 text-red-400 hover:bg-red-500/20 font-semibold px-6 py-3 rounded-xl text-sm transition flex items-center gap-2"
                >
                  <Trash2 size={16} /> WIPE ALL SITE CONTENT
                </button>
              </div>
            </div>

            {/* Security Audit Policies */}
            <div className="bg-[#151515] border border-white/10 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-white mb-3">Rate-Limiting & Protection Policies</h2>
              <ul className="space-y-2 text-sm text-neutral-400">
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-green-400" />
                  Public Passcode Gate (<code className="text-white">/api/verify-pin</code>): Limited to 5 failed attempts per 10 minutes per IP.
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-green-400" />
                  Admin Authentication (<code className="text-white">/api/admin/auth</code>): Throttled with exponential backoff on repeated failures.
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-green-400" />
                  Session Tokens: Signed HMAC-SHA256 tokens required on all <code className="text-white">/api/admin/*</code> routes.
                </li>
              </ul>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

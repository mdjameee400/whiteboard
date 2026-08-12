'use client'

import { ChangeEvent, FormEvent, PointerEvent as ReactPointerEvent, useCallback, useEffect, useRef, useState } from 'react'
import useSWR from 'swr'
import Pusher from 'pusher-js'
import { ArrowLeft, Download, Eraser, FileText, Image as ImageIcon, Paperclip, Pencil, Trash2, Undo2, X, RefreshCw } from 'lucide-react'

type Point = { x: number; y: number }
type Stroke = { id?: string; points: Point[]; color: string; width: number; erase?: boolean; username?: string }
type ChatMessage = { id?: string; initial: string; name: string; text: string; time: string }
type Attachment = { id?: string; username: string; pathname: string; filename: string; content_type: string; size: number; created_at?: string }

const COLORS = ['#111111', '#ffffff', '#777777', '#b4b4b4', '#dddddd']
const fetcher = (url: string) => fetch(url).then((r) => r.json())

function Gate({ mode, onSubmit }: { mode: 'passkey' | 'username'; onSubmit: (value: string) => void }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setValue('')
    setError('')
  }, [mode])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const clean = value.trim()

    if (mode === 'username') {
      if (clean.length < 2) return setError('Enter at least 2 characters.')
      onSubmit(clean)
      return
    }

    if (mode === 'passkey') {
      if (!clean) return setError('Passkey is required.')
      setLoading(true)
      setError('')

      try {
        const res = await fetch('/api/verify-pin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ passcode: clean }),
        })

        const data = await res.json()

        if (!res.ok || !data.success) {
          setError(data.error || 'Invalid passkey. Try again.')
          return
        }

        onSubmit(clean)
      } catch {
        setError('Network error verifying passcode. Please try again.')
      } finally {
        setLoading(false)
      }
    }
  }

  return (
    <div className="gate-overlay">
      <form className={`passkey-card ${mode === 'username' ? 'username-card' : ''}`} onSubmit={submit}>
        {mode === 'username' ? (
          <button className="gate-back" type="button" onClick={() => window.location.reload()} aria-label="Back to passkey">
            <ArrowLeft size={34} />
          </button>
        ) : (
          <button className="modal-close" type="button" aria-label="Close access dialog">
            <X size={18} />
          </button>
        )}

        <h1>{mode === 'passkey' ? 'ENTER PASSKEY TO ACCESS' : "Who's joining?"}</h1>
        {mode === 'username' && <p className="gate-subtitle">Enter your display name</p>}

        <label htmlFor="gate-value">{mode === 'passkey' ? 'Passkey' : 'Your name'}</label>
        <input
          id="gate-value"
          autoFocus
          type={mode === 'passkey' ? 'password' : 'text'}
          inputMode={mode === 'passkey' ? 'numeric' : 'text'}
          value={value}
          disabled={loading}
          onChange={(event) => {
            setValue(event.target.value)
            setError('')
          }}
          placeholder={mode === 'passkey' ? '••••••••••' : 'Your Name'}
          aria-describedby={error ? 'gate-error' : undefined}
        />

        {error && (
          <p id="gate-error" className="passkey-error" role="alert">
            {error}
          </p>
        )}

        {mode === 'passkey' && (
          <button className="forgot" type="button" onClick={() => alert('Please contact the site administrator for access passcodes.')}>
            FORGOT PASSKEY?
          </button>
        )}

        <button className="unlock flex items-center justify-center gap-2" type="submit" disabled={loading}>
          {loading && <RefreshCw size={16} className="animate-spin" />}
          {mode === 'passkey' ? 'UNLOCK WHITEBOARD' : 'ENTER WHITEBOARD'}
        </button>
      </form>
    </div>
  )
}

function Toolbar({
  tool,
  setTool,
  color,
  setColor,
  width,
  setWidth,
  onUndo,
  onClear,
}: {
  tool: 'pencil' | 'eraser'
  setTool: (v: 'pencil' | 'eraser') => void
  color: string
  setColor: (v: string) => void
  width: number
  setWidth: (v: number) => void
  onUndo: () => void
  onClear: () => void
}) {
  return (
    <div className="toolbar" aria-label="Drawing tools">
      <button className={tool === 'pencil' ? 'tool active' : 'tool'} onClick={() => setTool('pencil')}>
        <Pencil size={18} /> Pencil
      </button>
      <button className={tool === 'eraser' ? 'tool active' : 'tool'} onClick={() => setTool('eraser')}>
        <Eraser size={18} /> Eraser
      </button>
      <button className="icon-tool" onClick={onClear} aria-label="Clear whiteboard">
        <Trash2 size={17} />
      </button>
      <div className="divider" />
      <div className="colors" aria-label="Stroke color">
        {COLORS.map((item) => (
          <button
            key={item}
            aria-label={`Use ${item} stroke`}
            className={`color ${color === item ? 'selected' : ''}`}
            style={{ backgroundColor: item }}
            onClick={() => {
              setColor(item)
              setTool('pencil')
            }}
          />
        ))}
      </div>
      <div className="divider" />
      <label className="width-control">
        Stroke width{' '}
        <input type="range" min="1" max="8" value={width} onChange={(event) => setWidth(Number(event.target.value))} />
        <span>{width}</span>
      </label>
      <button className="icon-tool" onClick={onUndo} aria-label="Undo last stroke">
        <Undo2 size={17} />
      </button>
    </div>
  )
}

function WhiteboardCanvas({
  strokes,
  onStroke,
  tool,
  color,
  width,
}: {
  strokes: Stroke[]
  onStroke: (stroke: Stroke) => void
  tool: 'pencil' | 'eraser'
  color: string
  width: number
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const current = useRef<Stroke | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const ratio = window.devicePixelRatio || 1
    canvas.width = rect.width * ratio
    canvas.height = rect.height * ratio
    const context = canvas.getContext('2d')
    if (!context) return
    context.scale(ratio, ratio)
    context.fillStyle = '#fff'
    context.fillRect(0, 0, rect.width, rect.height)
    strokes.forEach((stroke) => {
      context.beginPath()
      context.strokeStyle = stroke.color
      context.lineWidth = stroke.width
      context.lineCap = 'round'
      context.lineJoin = 'round'
      stroke.points.forEach((point, index) => (index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y)))
      context.stroke()
    })
  }, [strokes])

  const point = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  const start = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    current.current = {
      points: [point(event)],
      color: tool === 'eraser' ? '#fff' : color,
      width: tool === 'eraser' ? width * 5 : width,
      erase: tool === 'eraser',
    }
    onStroke(current.current)
  }

  const move = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!current.current) return
    current.current.points.push(point(event))
    onStroke({ ...current.current })
  }

  return (
    <canvas
      ref={canvasRef}
      className="drawing-canvas"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={() => {
        current.current = null
      }}
      onPointerCancel={() => {
        current.current = null
      }}
      aria-label="Interactive whiteboard canvas"
    />
  )
}

function AttachmentCard({ attachment }: { attachment: Attachment }) {
  const url = `/api/file?pathname=${encodeURIComponent(attachment.pathname)}`
  const isImage = attachment.content_type.startsWith('image/')
  return (
    <div className="attachment-card">
      {isImage ? (
        <a href={url} target="_blank" rel="noreferrer">
          <img src={url} alt={attachment.filename} />
        </a>
      ) : (
        <div className="pdf-preview">
          <FileText size={25} />
          <span>PDF</span>
        </div>
      )}
      <div className="attachment-meta">
        <span title={attachment.filename}>{attachment.filename}</span>
        <a href={url} download={attachment.filename} aria-label={`Download ${attachment.filename}`}>
          <Download size={14} />
        </a>
      </div>
    </div>
  )
}

function ChatPanel({
  enabled,
  messages,
  attachments,
  onJoin,
  onSend,
  onUpload,
}: {
  enabled: boolean
  messages: ChatMessage[]
  attachments: Attachment[]
  onJoin: () => void
  onSend: (text: string) => void
  onUpload: (file: File) => Promise<void>
}) {
  const [text, setText] = useState('')
  const [uploading, setUploading] = useState(false)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (text.trim()) {
      onSend(text.trim())
      setText('')
    }
  }

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      await onUpload(file)
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  return (
    <aside className={`chat-panel ${!enabled ? 'chat-disabled' : ''}`}>
      <div className="chat-heading">
        <span>LIVE CHAT</span>
        <span>({messages.length + attachments.length})</span>
      </div>
      <div className="chat-list">
        {!enabled ? (
          <div className="chat-lock">
            <strong>Chat is disabled</strong>
            <span>Join the conversation to start chatting.</span>
            <button type="button" onClick={onJoin}>
              JOIN CHAT
            </button>
          </div>
        ) : (
          <>
            {messages.map((message, index) => (
              <div className="message" key={message.id || `${message.name}-${index}`}>
                <span className="avatar">{message.initial}</span>
                <div className="message-body">
                  <div>
                    <strong>{message.name}</strong>
                    <time>{message.time}</time>
                  </div>
                  <p>{message.text}</p>
                </div>
              </div>
            ))}
            {attachments.map((attachment, index) => (
              <div className="message" key={attachment.id || `${attachment.filename}-${index}`}>
                <span className="avatar">
                  <ImageIcon size={15} />
                </span>
                <div className="message-body">
                  <div>
                    <strong>{attachment.username}</strong>
                    <time>file</time>
                  </div>
                  <AttachmentCard attachment={attachment} />
                </div>
              </div>
            ))}
          </>
        )}
      </div>
      {enabled && (
        <form className="chat-form" onSubmit={submit}>
          <div className="chat-compose">
            <label className="attach-button" aria-label="Attach image or PDF">
              <Paperclip size={16} />
              <input type="file" accept="image/png,image/jpeg,image/gif,image/webp,application/pdf" onChange={upload} disabled={uploading} />
            </label>
            <input
              aria-label="Chat message"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={uploading ? 'Uploading...' : 'Type message...'}
              disabled={uploading}
            />
          </div>
          <button type="submit" disabled={uploading}>
            Send
          </button>
        </form>
      )}
    </aside>
  )
}

export default function Home() {
  const [stage, setStage] = useState<'passkey' | 'username' | 'ready'>('passkey')
  const [passcode, setPasscode] = useState('')
  const [username, setUsername] = useState('')
  const [chatJoined, setChatJoined] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [tool, setTool] = useState<'pencil' | 'eraser'>('pencil')
  const [color, setColor] = useState('#111')
  const [width, setWidth] = useState(3)
  const modalRef = useRef<HTMLDivElement>(null)

  const { data, mutate } = useSWR(stage === 'ready' ? `/api/room?passcode=${encodeURIComponent(passcode)}` : null, fetcher, {
    refreshInterval: 1200,
    revalidateOnFocus: true,
  })

  // Handle panic lock kick-out
  useEffect(() => {
    if (data?.locked) {
      alert('Site has been locked by administrator. Disconnecting...')
      setStage('passkey')
    }
  }, [data])

  // Subscribe to passcode-specific Pusher channel for real-time updates
  useEffect(() => {
    if (stage !== 'ready' || !passcode) return

    const pusherKey = process.env.NEXT_PUBLIC_PUSHER_KEY
    const pusherCluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER || 'mt1'

    if (!pusherKey) {
      console.warn('Pusher key not configured. Real-time updates disabled.')
      return
    }

    const pusher = new Pusher(pusherKey, {
      cluster: pusherCluster,
    })

    const channelName = `room-${passcode}`
    const channel = pusher.subscribe(channelName)

    channel.bind('new-message', () => {
      mutate()
    })

    channel.bind('new-stroke', () => {
      mutate()
    })

    channel.bind('new-attachment', () => {
      mutate()
    })

    return () => {
      channel.unbind_all()
      pusher.unsubscribe(channelName)
      pusher.disconnect()
    }
  }, [stage, passcode, mutate])

  // Handle global keyboard shortcuts and click outside to close chat
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeElement = document.activeElement as HTMLElement
      const isInInputField = activeElement?.tagName === 'INPUT' || activeElement?.tagName === 'TEXTAREA' || activeElement?.contentEditable === 'true'

      // Escape key to close chat
      if (e.key === 'Escape' && chatOpen) {
        setChatOpen(false)
        return
      }

      // "/" key to toggle chat (but not if typing in input field)
      if (e.key === '/' && !isInInputField) {
        e.preventDefault()
        toggleChat()
        return
      }
    }

    const handleClickOutside = (e: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
        setChatOpen(false)
      }
    }

    // Always listen for "/" key to toggle chat
    document.addEventListener('keydown', handleKeyDown)

    // Only listen for Escape and click outside when chat is open
    if (chatOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [chatOpen])

  const serverStrokes: Stroke[] = data?.strokes || []
  const attachments: Attachment[] = data?.attachments || []
  const messages: ChatMessage[] =
    data?.messages?.map((m: { id: string; username: string; text: string; created_at: string }) => ({
      id: m.id,
      initial: m.username[0]?.toUpperCase() || '?',
      name: m.username,
      text: m.text,
      time: new Date(m.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    })) || []

  const allStrokes = [...serverStrokes, ...strokes.filter((s) => !s.id)]

  const post = async (body: Record<string, unknown>) => {
    const res = await fetch('/api/room', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode, username, ...body }),
    })
    const json = await res.json()
    if (json?.locked) {
      alert('System locked by administrator.')
      setStage('passkey')
      return
    }
    mutate()
  }

  const addStroke = (stroke: Stroke) => {
    setStrokes((current) => [...current, stroke])
    if (stroke.points.length === 1) post({ type: 'stroke', ...stroke })
  }

  const toggleChat = useCallback(() => {
    setChatOpen((prev) => !prev)
  }, [])

  const joinChat = () => setChatJoined(true)
  const sendMessage = (text: string) => post({ type: 'message', text })

  const uploadAttachment = async (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    const uploadResponse = await fetch('/api/upload', { method: 'POST', body: formData })
    const uploaded = await uploadResponse.json()
    if (!uploadResponse.ok) throw new Error(uploaded.error || 'Upload failed')
    await post({ type: 'attachment', ...uploaded })
  }

  return (
    <main className="whiteboard-shell">
      <header className="app-header">
        <span>WHITEBOARD</span>
        {stage === 'ready' && (
          <span className="user-badge">
            <button
              className="chat-prefix"
              type="button"
              onClick={toggleChat}
              aria-label="Toggle chat (keyboard shortcut: /)"
              title="Click or press '/' to toggle chat"
            >
              /
            </button>
            <span>{username}</span>
          </span>
        )}
      </header>

      <section className="workspace">
        <div className="canvas-frame">
          <WhiteboardCanvas strokes={allStrokes} onStroke={addStroke} tool={tool} color={color} width={width} />
          <Toolbar
            tool={tool}
            setTool={setTool}
            color={color}
            setColor={setColor}
            width={width}
            setWidth={setWidth}
            onUndo={() => setStrokes((s) => s.slice(0, -1))}
            onClear={() => setStrokes([])}
          />
        </div>
        
        {chatOpen && (
          <div className="chat-modal-overlay">
            <div className="chat-modal" ref={modalRef}>
              <ChatPanel
                enabled={chatJoined}
                messages={messages}
                attachments={attachments}
                onJoin={joinChat}
                onSend={sendMessage}
                onUpload={uploadAttachment}
              />
            </div>
          </div>
        )}
      </section>

      <div className="status-spark" aria-hidden="true">
        ✦
      </div>

      {stage !== 'ready' && (
        <Gate
          mode={stage}
          onSubmit={(value) => {
            if (stage === 'passkey') {
              setPasscode(value)
              setStage('username')
            } else {
              setUsername(value)
              setStage('ready')
            }
          }}
        />
      )}
    </main>
  )
}

'use client'

import { FormEvent, PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react'
import { Eraser, Pencil, Trash2, Undo2, X } from 'lucide-react'

type Point = { x: number; y: number }
type Stroke = { points: Point[]; color: string; width: number; erase?: boolean }
type ChatMessage = { initial: string; name: string; text: string; time: string }

const COLORS = ['#111111', '#ffffff', '#777777', '#b4b4b4', '#dddddd']
const SEED_MESSAGES: ChatMessage[] = [
  { initial: 'R', name: 'Rahat', text: "Hey everyone! Let’s start sketching.", time: '10:31 AM' },
  { initial: 'U', name: 'User_813', text: 'Joined. PIN accepted.', time: '10:31 AM' },
  { initial: 'S', name: 'Samina', text: 'Drawing looks good!', time: '10:32 AM' },
  { initial: 'T', name: 'Tanvir', text: 'Added the UX flow ideas.', time: '10:32 AM' },
]

function PasskeyModal({ onUnlock }: { onUnlock: () => void }) {
  const [passkey, setPasskey] = useState('')
  const [error, setError] = useState('')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (passkey === '289') {
      setError('')
      onUnlock()
    } else {
      setError('Incorrect passkey. Try again.')
    }
  }
  return (
    <div className="gate-overlay">
      <form className="passkey-card" onSubmit={submit}>
        <button className="modal-close" type="button" aria-label="Close access dialog"><X size={18} /></button>
        <h1>ENTER PASSKEY TO ACCESS</h1>
        <label htmlFor="passkey">Passkey</label>
        <input id="passkey" autoFocus type="password" inputMode="numeric" value={passkey} onChange={(event) => { setPasskey(event.target.value); setError('') }} placeholder="••••••••••" aria-describedby={error ? 'passkey-error' : undefined} />
        {error && <p id="passkey-error" className="passkey-error" role="alert">{error}</p>}
        <button className="forgot" type="button">FORGOT PASSKEY?</button>
        <button className="unlock" type="submit">UNLOCK WHITEBOARD</button>
      </form>
    </div>
  )
}

function Toolbar({ tool, setTool, color, setColor, width, setWidth, onUndo, onClear }: { tool: 'pencil' | 'eraser'; setTool: (tool: 'pencil' | 'eraser') => void; color: string; setColor: (color: string) => void; width: number; setWidth: (width: number) => void; onUndo: () => void; onClear: () => void }) {
  return <div className="toolbar" aria-label="Drawing tools">
    <button className={tool === 'pencil' ? 'tool active' : 'tool'} onClick={() => setTool('pencil')}><Pencil size={18} /> Pencil</button>
    <button className={tool === 'eraser' ? 'tool active' : 'tool'} onClick={() => setTool('eraser')}><Eraser size={18} /> Eraser</button>
    <button className="icon-tool" onClick={onClear} aria-label="Clear whiteboard"><Trash2 size={17} /></button>
    <div className="divider" />
    <div className="colors" aria-label="Stroke color">{COLORS.map((item) => <button key={item} aria-label={`Use ${item} stroke`} className={`color ${color === item ? 'selected' : ''}`} style={{ backgroundColor: item }} onClick={() => { setColor(item); setTool('pencil') }} />)}</div>
    <div className="divider" />
    <label className="width-control">Stroke width <input type="range" min="1" max="8" value={width} onChange={(event) => setWidth(Number(event.target.value))} /><span>{width}</span></label>
    <button className="icon-tool" onClick={onUndo} aria-label="Undo last stroke"><Undo2 size={17} /></button>
  </div>
}

function ChatPanel({ messages, onSend }: { messages: ChatMessage[]; onSend: (text: string) => void }) {
  const [text, setText] = useState('')
  const submit = (event: FormEvent) => { event.preventDefault(); if (text.trim()) { onSend(text.trim()); setText('') } }
  return <aside className="chat-panel"><div className="chat-heading"><span>LIVE CHAT</span><span>({messages.length})</span></div><div className="chat-list">{messages.map((message, index) => <div className="message" key={`${message.name}-${index}`}><span className="avatar">{message.initial}</span><div className="message-body"><div><strong>{message.name}</strong><time>{message.time}</time></div><p>{message.text}</p></div></div>)}</div><form className="chat-form" onSubmit={submit}><input aria-label="Chat message" value={text} onChange={(event) => setText(event.target.value)} placeholder="Type message..." /><button type="submit">Send</button></form></aside>
}

function WhiteboardCanvas({ strokes, setStrokes, tool, color, width }: { strokes: Stroke[]; setStrokes: (strokes: Stroke[]) => void; tool: 'pencil' | 'eraser'; color: string; width: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const current = useRef<Stroke | null>(null)
  useEffect(() => { const canvas = canvasRef.current; if (!canvas) return; const rect = canvas.getBoundingClientRect(); const ratio = window.devicePixelRatio || 1; canvas.width = rect.width * ratio; canvas.height = rect.height * ratio; const context = canvas.getContext('2d'); if (!context) return; context.scale(ratio, ratio); context.fillStyle = '#fff'; context.fillRect(0, 0, rect.width, rect.height); strokes.forEach((stroke) => { context.beginPath(); context.strokeStyle = stroke.color; context.lineWidth = stroke.width; context.lineCap = 'round'; context.lineJoin = 'round'; stroke.points.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y)); context.stroke() }) }, [strokes])
  const point = (event: ReactPointerEvent<HTMLCanvasElement>) => { const rect = event.currentTarget.getBoundingClientRect(); return { x: event.clientX - rect.left, y: event.clientY - rect.top } }
  const start = (event: ReactPointerEvent<HTMLCanvasElement>) => { event.currentTarget.setPointerCapture(event.pointerId); drawing.current = true; current.current = { points: [point(event)], color: tool === 'eraser' ? '#ffffff' : color, width: tool === 'eraser' ? width * 5 : width }; setStrokes([...strokes, current.current]) }
  const move = (event: ReactPointerEvent<HTMLCanvasElement>) => { if (!drawing.current || !current.current) return; current.current.points.push(point(event)); setStrokes([...strokes.slice(0, -1), current.current]) }
  const end = () => { drawing.current = false; current.current = null }
  return <canvas ref={canvasRef} className="drawing-canvas" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} aria-label="Interactive whiteboard canvas" />
}

export default function Home() {
  const [unlocked, setUnlocked] = useState(false)
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [tool, setTool] = useState<'pencil' | 'eraser'>('pencil')
  const [color, setColor] = useState('#111111')
  const [width, setWidth] = useState(3)
  const [messages, setMessages] = useState(SEED_MESSAGES)
  return <main className="whiteboard-shell">
    <header className="app-header"><span>WHITEBOARD</span></header>
    <section className="workspace">
      <div className="canvas-frame"><WhiteboardCanvas strokes={strokes} setStrokes={setStrokes} tool={tool} color={color} width={width} /><Toolbar tool={tool} setTool={setTool} color={color} setColor={setColor} width={width} setWidth={setWidth} onUndo={() => setStrokes(strokes.slice(0, -1))} onClear={() => setStrokes([])} /></div>
      <ChatPanel messages={messages} onSend={(text) => setMessages([...messages, { initial: 'Y', name: 'You', text, time: 'Now' }])} />
    </section>
    <div className="status-spark" aria-hidden="true">✦</div>
    {!unlocked && <PasskeyModal onUnlock={() => setUnlocked(true)} />}
  </main>
}

'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { QRCodeCanvas as QRCode } from 'qrcode.react'

interface Player { id: string; nickname: string; comfort_level: string }

export default function LobbyPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [players, setPlayers] = useState<Player[]>([])
  const [sessionCode, setSessionCode] = useState('')
  const [status, setStatus] = useState('lobby')
  const [starting, setStarting] = useState(false)
  const [offline, setOffline] = useState(false)
  const [lastOk, setLastOk] = useState(Date.now())

  const poll = useCallback(async () => {
    try {
      const res = await fetch(`/api/sessions/${id}/lobby`)
      if (!res.ok) throw new Error()
      const data = await res.json()
      setPlayers(data.players)
      setSessionCode(data.sessionCode)
      setStatus(data.status)
      setLastOk(Date.now())
      setOffline(false)
      if (data.status === 'active') router.push(`/session/${id}/vote`)
    } catch {
      if (Date.now() - lastOk > 10_000) setOffline(true)
    }
  }, [id, lastOk, router])

  useEffect(() => {
    poll()
    const t = setInterval(poll, 2000)
    return () => clearInterval(t)
  }, [poll])

  async function startGame() {
    setStarting(true)
    const token = localStorage.getItem('instigate_player_token')
    const res = await fetch(`/api/sessions/${id}/rounds/start`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    })
    if (res.ok) {
      const data = await res.json()
      localStorage.setItem('instigate_current_round', data.roundId)
      router.push(`/session/${id}/vote`)
    } else {
      setStarting(false)
    }
  }

  const joinUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/join/${sessionCode}`
    : ''

  return (
    <main className="min-h-screen bg-black text-white flex flex-col items-center p-6 pt-12">
      {offline && (
        <div className="fixed top-0 inset-x-0 bg-red-900 text-white text-sm text-center py-2">
          Waiting for connection…
        </div>
      )}

      <p className="text-zinc-400 text-sm mb-1">Session code</p>
      <h1 className="text-6xl font-bold tracking-widest mb-6">{sessionCode}</h1>

      {joinUrl && (
        <div className="bg-white p-3 rounded-xl mb-6">
          <QRCode value={joinUrl} size={160} />
        </div>
      )}

      <p className="text-zinc-400 text-sm mb-4">
        Scan to join or share the code above
      </p>

      <div className="w-full max-w-sm mb-8">
        <p className="text-zinc-400 text-sm mb-2">{players.length} player{players.length !== 1 ? 's' : ''}</p>
        <div className="flex flex-col gap-2">
          {players.map(p => (
            <div key={p.id} className="bg-zinc-900 rounded-lg px-4 py-3 flex items-center justify-between">
              <span>{p.nickname}</span>
              <span className="text-xs text-zinc-500 capitalize">{p.comfort_level}</span>
            </div>
          ))}
        </div>
      </div>

      {players.length >= 2 && (
        <button
          onClick={startGame}
          disabled={starting}
          className="w-full max-w-sm bg-white text-black font-semibold py-4 rounded-xl text-lg disabled:opacity-40"
        >
          {starting ? 'Starting…' : 'Start Game'}
        </button>
      )}

      {players.length < 2 && (
        <p className="text-zinc-500 text-sm">Waiting for at least 2 players…</p>
      )}
    </main>
  )
}

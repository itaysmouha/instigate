'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { getDeviceFingerprint } from '@/lib/squad'

export default function Home() {
  const router = useRouter()
  const [nickname, setNickname] = useState('')
  const [contextSeed, setContextSeed] = useState('')
  const [vibe, setVibe] = useState(2)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!nickname.trim()) return
    setLoading(true)
    setError('')
    try {
      const fp = await getDeviceFingerprint()
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname: nickname.trim(), contextSeed, vibe, deviceFingerprint: fp }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      localStorage.setItem('instigate_player_token', data.hostToken)
      router.push(`/session/${data.sessionId}/lobby`)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6">
      <h1 className="text-4xl font-bold mb-2">Instigate</h1>
      <p className="text-zinc-400 mb-8 text-center">The nightlife game for friend groups</p>

      <form onSubmit={handleCreate} className="w-full max-w-sm flex flex-col gap-4">
        <div>
          <label className="block text-sm text-zinc-400 mb-1">Your nickname</label>
          <input
            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-3 text-white placeholder-zinc-500 focus:outline-none focus:border-white"
            placeholder="e.g. Jake"
            value={nickname}
            onChange={e => setNickname(e.target.value)}
            maxLength={20}
          />
        </div>

        <div>
          <label className="block text-sm text-zinc-400 mb-1">
            Vibe level <span className="text-zinc-500">({['Low-key', 'Chill', 'Hyped', 'Unhinged'][vibe - 1]})</span>
          </label>
          <input
            type="range"
            min={1}
            max={4}
            value={vibe}
            onChange={e => setVibe(Number(e.target.value))}
            className="w-full accent-white"
          />
        </div>

        <div>
          <label className="block text-sm text-zinc-400 mb-1">
            Context seed <span className="text-zinc-500">(optional — {contextSeed.length}/200)</span>
          </label>
          <textarea
            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-3 text-white placeholder-zinc-500 focus:outline-none focus:border-white resize-none"
            placeholder="e.g. rooftop bar in NYC, celebrating graduation, 6 people"
            value={contextSeed}
            onChange={e => setContextSeed(e.target.value.slice(0, 200))}
            rows={2}
          />
        </div>

        {error && <p className="text-red-400 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={loading || !nickname.trim()}
          className="bg-white text-black font-semibold py-3 rounded-lg disabled:opacity-40"
        >
          {loading ? 'Creating…' : 'Start Session'}
        </button>
      </form>

      <p className="mt-6 text-zinc-500 text-sm">
        Joining? Ask the host for the session code.
      </p>
    </main>
  )
}

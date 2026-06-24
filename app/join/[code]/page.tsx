'use client'

import { useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { getDeviceFingerprint, saveLocalSquad } from '@/lib/squad'

const COMFORT_OPTIONS = [
  { value: 'chill', label: 'Chill', desc: 'Funny & competitive only' },
  { value: 'social', label: 'Social', desc: 'Includes bold social' },
  { value: 'bold', label: 'Bold', desc: 'Everything goes' },
]

export default function JoinPage() {
  const router = useRouter()
  const { code } = useParams<{ code: string }>()
  const [nickname, setNickname] = useState('')
  const [comfort, setComfort] = useState('social')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault()
    if (!nickname.trim()) return
    setLoading(true)
    setError('')
    try {
      // Resolve session code → session id
      const { createSupabaseClient } = await import('@/lib/supabase/client')
      const supabase = createSupabaseClient()
      const { data: session } = await supabase
        .from('sessions')
        .select('id')
        .eq('session_code', code.toUpperCase())
        .single()
      if (!session) throw new Error('Session not found')

      const fp = await getDeviceFingerprint()
      const res = await fetch(`/api/sessions/${session.id}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nickname: nickname.trim(),
          comfortLevel: comfort,
          hardLimits: [],
          deviceFingerprint: fp,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      localStorage.setItem('instigate_player_token', data.anonToken)
      localStorage.setItem('instigate_player_id', data.playerId)
      if (data.squadCode) saveLocalSquad('', data.squadCode)

      router.push(`/session/${session.id}/lobby`)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6">
      <h1 className="text-3xl font-bold mb-1">Joining {code.toUpperCase()}</h1>
      <p className="text-zinc-400 mb-8">Set yourself up before jumping in</p>

      <form onSubmit={handleJoin} className="w-full max-w-sm flex flex-col gap-4">
        <div>
          <label className="block text-sm text-zinc-400 mb-1">Your nickname</label>
          <input
            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-3 text-white placeholder-zinc-500 focus:outline-none focus:border-white"
            placeholder="e.g. Mia"
            value={nickname}
            onChange={e => setNickname(e.target.value)}
            maxLength={20}
          />
        </div>

        <div>
          <label className="block text-sm text-zinc-400 mb-2">Comfort level</label>
          <div className="flex flex-col gap-2">
            {COMFORT_OPTIONS.map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setComfort(opt.value)}
                className={`flex items-center justify-between px-4 py-3 rounded-lg border text-left transition-colors ${
                  comfort === opt.value
                    ? 'border-white bg-zinc-800'
                    : 'border-zinc-700 bg-zinc-900'
                }`}
              >
                <span className="font-medium">{opt.label}</span>
                <span className="text-sm text-zinc-400">{opt.desc}</span>
              </button>
            ))}
          </div>
        </div>

        {error && <p className="text-red-400 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={loading || !nickname.trim()}
          className="bg-white text-black font-semibold py-3 rounded-lg disabled:opacity-40 mt-2"
        >
          {loading ? 'Joining…' : "Let's go"}
        </button>
      </form>
    </main>
  )
}

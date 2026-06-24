'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'

interface Prompt { id: string; text: string }

const FUN_RATINGS = [
  { value: 'too_little', label: '😐', desc: 'Too tame' },
  { value: 'right', label: '👍', desc: 'Just right' },
  { value: 'too_much', label: '🔥', desc: 'Too wild' },
]

export default function MissionPage() {
  const { id: sessionId } = useParams<{ id: string }>()
  const router = useRouter()
  const [prompt, setPrompt] = useState<Prompt | null>(null)
  const [selectedPlayer, setSelectedPlayer] = useState('')
  const [funRating, setFunRating] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [offline, setOffline] = useState(false)
  const [roundId, setRoundId] = useState('')

  const load = useCallback(async () => {
    const rid = localStorage.getItem('instigate_current_round')
    if (!rid) return
    setRoundId(rid)
    try {
      const res = await fetch(`/api/rounds/${rid}`)
      const data = await res.json()
      if (!data.winnerPromptId) return

      const { createSupabaseClient } = await import('@/lib/supabase/client')
      const supabase = createSupabaseClient()
      const [{ data: promptData }, { data: playerData }] = await Promise.all([
        supabase.from('prompts').select('id, text').eq('id', data.winnerPromptId).single(),
        supabase.from('players').select('nickname').eq('id', data.selectedPlayerId).single(),
      ])
      setPrompt(promptData)
      setSelectedPlayer(playerData?.nickname ?? '')
    } catch {
      setOffline(true)
    }
  }, [])

  useEffect(() => { load() }, [load])

  async function handleComplete(status: 'completed' | 'skipped') {
    if (!funRating && status === 'completed') return
    setSubmitting(true)
    const token = localStorage.getItem('instigate_player_token')
    await fetch(`/api/rounds/${roundId}/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ completionStatus: status, funRating: status === 'completed' ? funRating : null }),
    })
    setSubmitting(false)
    nextRound()
  }

  async function nextRound() {
    const token = localStorage.getItem('instigate_player_token')
    const res = await fetch(`/api/sessions/${sessionId}/rounds/start`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    })
    if (res.ok) {
      const data = await res.json()
      localStorage.setItem('instigate_current_round', data.roundId)
      router.push(`/session/${sessionId}/vote`)
    }
  }

  if (!prompt) {
    return (
      <main className="min-h-screen bg-black text-white flex items-center justify-center">
        <p className="text-zinc-400">Loading mission…</p>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-black text-white flex flex-col items-center justify-between p-6 pt-12 pb-10">
      {offline && (
        <div className="fixed top-0 inset-x-0 bg-red-900 text-white text-sm text-center py-2">
          Waiting for connection…
        </div>
      )}

      <div className="flex flex-col items-center gap-4 w-full max-w-sm">
        <p className="text-zinc-400 text-sm uppercase tracking-widest">Mission</p>
        <div className="bg-zinc-900 rounded-2xl p-6 w-full">
          <p className="text-2xl font-medium leading-snug text-center">{prompt.text}</p>
        </div>
        <p className="text-zinc-300">
          <span className="text-white font-semibold">{selectedPlayer}</span>
          {' '}is on the clock
        </p>
      </div>

      <div className="w-full max-w-sm flex flex-col gap-4">
        <div>
          <p className="text-zinc-400 text-sm text-center mb-3">How was it?</p>
          <div className="flex gap-3 justify-center">
            {FUN_RATINGS.map(r => (
              <button
                key={r.value}
                onClick={() => setFunRating(r.value)}
                className={`flex flex-col items-center gap-1 px-4 py-3 rounded-xl border transition-colors ${
                  funRating === r.value ? 'border-white bg-zinc-800' : 'border-zinc-700'
                }`}
              >
                <span className="text-2xl">{r.label}</span>
                <span className="text-xs text-zinc-400">{r.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={() => handleComplete('completed')}
          disabled={!funRating || submitting}
          className="bg-white text-black font-semibold py-4 rounded-xl text-lg disabled:opacity-40"
        >
          Done ✓
        </button>

        <button
          onClick={() => handleComplete('skipped')}
          disabled={submitting}
          className="text-zinc-500 py-2 text-sm"
        >
          Skip
        </button>
      </div>
    </main>
  )
}

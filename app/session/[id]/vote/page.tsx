'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'

interface Prompt { id: string; text: string; category: string }
interface RoundState {
  status: string
  expiresAt: string
  promptAId: string
  promptBId: string
  selectedPlayerId: string
  winnerPromptId: string | null
  votes: Record<string, string>
}

export default function VotePage() {
  const { id: sessionId } = useParams<{ id: string }>()
  const router = useRouter()
  const [round, setRound] = useState<RoundState | null>(null)
  const [promptA, setPromptA] = useState<Prompt | null>(null)
  const [promptB, setPromptB] = useState<Prompt | null>(null)
  const [timeLeft, setTimeLeft] = useState(30)
  const [myVote, setMyVote] = useState<string | null>(null)
  const [voting, setVoting] = useState(false)
  const [offline, setOffline] = useState(false)
  const lastOkRef = useRef(Date.now())
  const roundIdRef = useRef<string>('')

  const fetchPrompts = useCallback(async (aId: string, bId: string) => {
    const { createSupabaseClient } = await import('@/lib/supabase/client')
    const supabase = createSupabaseClient()
    const { data } = await supabase.from('prompts').select('id, text, category').in('id', [aId, bId])
    if (!data) return
    setPromptA(data.find(p => p.id === aId) ?? null)
    setPromptB(data.find(p => p.id === bId) ?? null)
  }, [])

  const poll = useCallback(async () => {
    const roundId = localStorage.getItem('instigate_current_round')
    if (!roundId) return
    roundIdRef.current = roundId
    try {
      const res = await fetch(`/api/rounds/${roundId}`)
      if (!res.ok) throw new Error()
      const data: RoundState = await res.json()
      setRound(data)
      lastOkRef.current = Date.now()
      setOffline(false)

      if (!promptA && data.promptAId) fetchPrompts(data.promptAId, data.promptBId)

      const myId = localStorage.getItem('instigate_player_id') ?? ''
      if (data.votes[myId]) setMyVote(data.votes[myId])

      if (data.status === 'voting_complete' || data.status === 'mission_active' || data.status === 'completed') {
        router.push(`/session/${sessionId}/mission`)
      }
    } catch {
      if (Date.now() - lastOkRef.current > 10_000) setOffline(true)
    }
  }, [sessionId, promptA, fetchPrompts, router])

  useEffect(() => {
    poll()
    const t = setInterval(poll, 2000)
    return () => clearInterval(t)
  }, [poll])

  useEffect(() => {
    if (!round) return
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((new Date(round.expiresAt).getTime() - Date.now()) / 1000))
      setTimeLeft(remaining)
    }
    tick()
    const t = setInterval(tick, 500)
    return () => clearInterval(t)
  }, [round])

  async function castVote(promptId: string) {
    if (myVote || voting) return
    setVoting(true)
    const token = localStorage.getItem('instigate_player_token')
    const roundId = roundIdRef.current
    await fetch(`/api/rounds/${roundId}/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ chosenPromptId: promptId }),
    })
    setMyVote(promptId)
    setVoting(false)
  }

  if (!round || !promptA || !promptB) {
    return (
      <main className="min-h-screen bg-black text-white flex items-center justify-center">
        <p className="text-zinc-400">Loading round…</p>
      </main>
    )
  }

  const totalVotes = Object.keys(round.votes).length
  const votesA = Object.values(round.votes).filter(v => v === promptA.id).length
  const votesB = Object.values(round.votes).filter(v => v === promptB.id).length

  return (
    <main className="min-h-screen bg-black text-white flex flex-col items-center p-6 pt-10">
      {offline && (
        <div className="fixed top-0 inset-x-0 bg-red-900 text-white text-sm text-center py-2">
          Waiting for connection…
        </div>
      )}

      <div className="flex items-center gap-2 mb-6">
        <span className={`text-5xl font-bold tabular-nums ${timeLeft <= 5 ? 'text-red-400' : 'text-white'}`}>
          {timeLeft}
        </span>
        <span className="text-zinc-400">s</span>
      </div>

      <p className="text-zinc-400 text-sm mb-6">
        {myVote ? `Voted · ${totalVotes} vote${totalVotes !== 1 ? 's' : ''} in` : 'Vote for a mission'}
      </p>

      <div className="w-full max-w-sm flex flex-col gap-4">
        {[promptA, promptB].map(prompt => {
          const votes = prompt.id === promptA.id ? votesA : votesB
          const isMyVote = myVote === prompt.id
          return (
            <button
              key={prompt.id}
              onClick={() => castVote(prompt.id)}
              disabled={!!myVote || voting}
              className={`w-full text-left p-5 rounded-2xl border-2 transition-all ${
                isMyVote
                  ? 'border-white bg-zinc-800'
                  : myVote
                  ? 'border-zinc-700 bg-zinc-900 opacity-60'
                  : 'border-zinc-700 bg-zinc-900 hover:border-zinc-400'
              }`}
            >
              <p className="text-base leading-snug mb-3">{prompt.text}</p>
              {myVote && (
                <p className="text-xs text-zinc-400">{votes} vote{votes !== 1 ? 's' : ''}</p>
              )}
            </button>
          )
        })}
      </div>
    </main>
  )
}

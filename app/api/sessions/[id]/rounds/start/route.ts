import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'
import { selectPromptPair } from '@/lib/prompt-engine'
import { verifyPlayerToken } from '@/lib/auth'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: sessionId } = await params

  const player = await verifyPlayerToken(req, sessionId)
  if (!player) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Pick a random player to be in the hot seat
  const { data: players } = await supabaseAdmin
    .from('players')
    .select('id')
    .eq('session_id', sessionId)

  if (!players || players.length === 0) {
    return NextResponse.json({ error: 'No players' }, { status: 400 })
  }

  const selectedPlayer = players[Math.floor(Math.random() * players.length)]

  const { promptA, promptB } = await selectPromptPair(sessionId, selectedPlayer.id)

  const expiresAt = new Date(Date.now() + 30_000).toISOString()

  const { data: round, error } = await supabaseAdmin
    .from('rounds')
    .insert({
      session_id: sessionId,
      selected_player_id: selectedPlayer.id,
      prompt_a_id: promptA.id,
      prompt_b_id: promptB.id,
      round_expires_at: expiresAt,
    })
    .select('id')
    .single()

  if (error) return NextResponse.json({ error: 'Failed to start round' }, { status: 500 })

  await supabaseAdmin
    .from('sessions')
    .update({ status: 'active' })
    .eq('id', sessionId)
    .eq('status', 'lobby')

  return NextResponse.json({
    roundId: round.id,
    promptA,
    promptB,
    selectedPlayerId: selectedPlayer.id,
    expiresAt,
  })
}

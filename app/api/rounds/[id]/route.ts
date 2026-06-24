import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: roundId } = await params

  const { data: round } = await supabaseAdmin
    .from('rounds')
    .select('status, winner_prompt_id, round_expires_at, selected_player_id, prompt_a_id, prompt_b_id')
    .eq('id', roundId)
    .single()

  if (!round) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { data: votes } = await supabaseAdmin
    .from('votes')
    .select('player_id, chosen_prompt_id')
    .eq('round_id', roundId)

  const voteMap: Record<string, string> = {}
  for (const v of votes ?? []) voteMap[v.player_id] = v.chosen_prompt_id

  return NextResponse.json({
    status: round.status,
    winnerPromptId: round.winner_prompt_id,
    expiresAt: round.round_expires_at,
    selectedPlayerId: round.selected_player_id,
    promptAId: round.prompt_a_id,
    promptBId: round.prompt_b_id,
    votes: voteMap,
  })
}

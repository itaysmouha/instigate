import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'
import { verifyPlayerToken } from '@/lib/auth'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: roundId } = await params
  const { chosenPromptId } = await req.json()

  const { data: round } = await supabaseAdmin
    .from('rounds')
    .select('session_id, status')
    .eq('id', roundId)
    .single()

  if (!round) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (round.status !== 'voting') return NextResponse.json({ error: 'Voting closed' }, { status: 400 })

  const player = await verifyPlayerToken(req, round.session_id)
  if (!player) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { error } = await supabaseAdmin.from('votes').insert({
    round_id: roundId,
    player_id: player.id,
    chosen_prompt_id: chosenPromptId,
  })

  if (error?.code === '23505') {
    return NextResponse.json({ error: 'Already voted' }, { status: 409 })
  }
  if (error) return NextResponse.json({ error: 'Vote failed' }, { status: 500 })

  return NextResponse.json({ ok: true })
}

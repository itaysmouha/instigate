import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'
import { verifyPlayerToken } from '@/lib/auth'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: sessionId } = await params

  const player = await verifyPlayerToken(req, sessionId)
  if (!player) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await supabaseAdmin
    .from('sessions')
    .update({ status: 'ended' })
    .eq('id', sessionId)

  const { data: rounds } = await supabaseAdmin
    .from('rounds')
    .select('completion_status, fun_rating, prompt_a_id, prompt_b_id, winner_prompt_id')
    .eq('session_id', sessionId)

  const completed = rounds?.filter(r => r.completion_status === 'completed').length ?? 0
  const skipped = rounds?.filter(r => r.completion_status === 'skipped').length ?? 0

  const { data: session } = await supabaseAdmin
    .from('sessions')
    .select('squad_id')
    .eq('id', sessionId)
    .single()

  if (session?.squad_id) {
    await supabaseAdmin.from('session_history').insert({
      squad_id: session.squad_id,
      session_id: sessionId,
      missions_completed: completed,
      missions_skipped: skipped,
    })
    await supabaseAdmin
      .from('squads')
      .update({ session_count: supabaseAdmin.rpc('increment', { x: 1 }) })
      .eq('id', session.squad_id)
  }

  return NextResponse.json({ ok: true, recapUrl: `/session/${sessionId}/recap` })
}

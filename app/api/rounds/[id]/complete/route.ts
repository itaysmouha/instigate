import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'
import { verifyPlayerToken } from '@/lib/auth'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: roundId } = await params
  const { completionStatus, funRating } = await req.json()

  const { data: round } = await supabaseAdmin
    .from('rounds')
    .select('session_id')
    .eq('id', roundId)
    .single()

  if (!round) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const player = await verifyPlayerToken(req, round.session_id)
  if (!player) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await supabaseAdmin
    .from('rounds')
    .update({ status: 'completed', completion_status: completionStatus, fun_rating: funRating })
    .eq('id', roundId)

  let recalibrated = false

  if (completionStatus === 'skipped') {
    const { data: session } = await supabaseAdmin
      .from('sessions')
      .select('vibe, recalibration_counter')
      .eq('id', round.session_id)
      .single()

    if (session) {
      const newCounter = session.recalibration_counter + 1
      if (newCounter >= 2) {
        const newVibe = Math.max(1, session.vibe - 1)
        await supabaseAdmin
          .from('sessions')
          .update({ vibe: newVibe, recalibration_counter: 0 })
          .eq('id', round.session_id)
        recalibrated = true
      } else {
        await supabaseAdmin
          .from('sessions')
          .update({ recalibration_counter: newCounter })
          .eq('id', round.session_id)
      }
    }
  } else {
    await supabaseAdmin
      .from('sessions')
      .update({ recalibration_counter: 0 })
      .eq('id', round.session_id)
  }

  return NextResponse.json({ ok: true, recalibrated })
}

import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: sessionId } = await params
  const { nickname, comfortLevel, hardLimits, deviceFingerprint } = await req.json()

  const { data: session } = await supabaseAdmin
    .from('sessions')
    .select('id, status')
    .eq('id', sessionId)
    .single()

  if (!session || session.status !== 'lobby') {
    return NextResponse.json({ error: 'Session not available' }, { status: 400 })
  }

  const { data: player, error } = await supabaseAdmin
    .from('players')
    .insert({
      session_id: sessionId,
      supabase_user_id: crypto.randomUUID(),
      nickname,
      comfort_level: comfortLevel ?? 'social',
      hard_limits: hardLimits ?? [],
    })
    .select('id')
    .single()

  if (error) return NextResponse.json({ error: 'Failed to join' }, { status: 500 })

  let squadCode = ''
  if (deviceFingerprint) {
    const { data: squad } = await supabaseAdmin
      .from('squads')
      .select('squad_code')
      .eq('device_fingerprint', deviceFingerprint)
      .single()
    squadCode = squad?.squad_code ?? ''
  }

  // M1: player.id is the token — verified server-side by ID lookup
  return NextResponse.json({
    playerId: player.id,
    anonToken: player.id,
    squadCode,
  })
}

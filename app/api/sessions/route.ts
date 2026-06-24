import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'
import { generateCode } from '@/lib/session-code'

export async function POST(req: NextRequest) {
  const { nickname, contextSeed, vibe, deviceFingerprint } = await req.json()

  // Find or create squad by fingerprint
  let squadId: string | null = null
  if (deviceFingerprint) {
    const { data: existing } = await supabaseAdmin
      .from('squads')
      .select('id')
      .eq('device_fingerprint', deviceFingerprint)
      .single()

    if (existing) {
      squadId = existing.id
    } else {
      const { data: newSquad } = await supabaseAdmin
        .from('squads')
        .insert({ device_fingerprint: deviceFingerprint, squad_code: generateCode() })
        .select('id')
        .single()
      squadId = newSquad?.id ?? null
    }
  }

  const sessionCode = generateCode()
  const { data: session, error } = await supabaseAdmin
    .from('sessions')
    .insert({
      squad_id: squadId,
      session_code: sessionCode,
      vibe: vibe ?? 2,
      context_seed: contextSeed?.slice(0, 200) ?? null,
    })
    .select('id, session_code')
    .single()

  if (error) return NextResponse.json({ error: 'Failed to create session' }, { status: 500 })

  // Create host player row
  const { data: player } = await supabaseAdmin
    .from('players')
    .insert({
      session_id: session.id,
      supabase_user_id: crypto.randomUUID(),
      nickname,
      comfort_level: 'social',
    })
    .select('id')
    .single()

  return NextResponse.json({
    sessionId: session.id,
    sessionCode: session.session_code,
    hostToken: player?.id ?? '',
  })
}

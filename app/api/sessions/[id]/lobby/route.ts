import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: sessionId } = await params

  const { data: session } = await supabaseAdmin
    .from('sessions')
    .select('status, session_code')
    .eq('id', sessionId)
    .single()

  if (!session) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { data: players } = await supabaseAdmin
    .from('players')
    .select('id, nickname, comfort_level')
    .eq('session_id', sessionId)
    .order('created_at')

  return NextResponse.json({
    players: players ?? [],
    status: session.status,
    sessionCode: session.session_code,
  })
}

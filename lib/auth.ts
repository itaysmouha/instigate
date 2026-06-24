import { NextRequest } from 'next/server'
import { supabaseAdmin } from './supabase/server'

// M1: token = player UUID, verified by DB lookup
export async function verifyPlayerToken(req: NextRequest, sessionId: string) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '')
  if (!token) return null

  const { data: player } = await supabaseAdmin
    .from('players')
    .select('id')
    .eq('id', token)
    .eq('session_id', sessionId)
    .single()

  return player ?? null
}

import { supabaseAdmin } from './supabase/server'

const COMFORT_CATEGORIES: Record<string, string[]> = {
  chill: ['funny_performance', 'competition'],
  social: ['funny_performance', 'competition', 'bold_social'],
  bold: ['funny_performance', 'competition', 'bold_social', 'flirty', 'nightlife'],
}

export async function selectPromptPair(sessionId: string, playerId: string) {
  const { data: session } = await supabaseAdmin
    .from('sessions')
    .select('vibe')
    .eq('id', sessionId)
    .single()
  if (!session) throw new Error('Session not found')

  const { data: player } = await supabaseAdmin
    .from('players')
    .select('comfort_level, hard_limits')
    .eq('id', playerId)
    .single()
  if (!player) throw new Error('Player not found')

  const allowedCategories = COMFORT_CATEGORIES[player.comfort_level] ?? COMFORT_CATEGORIES.social
  const hardLimits: string[] = player.hard_limits ?? []

  const pick = async (vibe: number) => {
    let q = supabaseAdmin
      .from('prompts')
      .select('id, text, category, intensity')
      .eq('is_active', true)
      .lte('intensity', vibe)
      .in('category', allowedCategories)

    if (hardLimits.includes('no_stranger')) q = q.eq('requires_stranger', false)
    if (hardLimits.includes('no_staff')) q = q.eq('requires_staff', false)
    if (hardLimits.includes('no_flirty')) q = q.eq('requires_flirty', false)

    const { data } = await q
    return data ?? []
  }

  let candidates = await pick(session.vibe)
  if (candidates.length < 2 && session.vibe > 1) {
    candidates = await pick(session.vibe - 1)
  }
  if (candidates.length < 2) throw new Error('Not enough prompts for filter')

  const shuffled = [...candidates].sort(() => Math.random() - 0.5)
  return { promptA: shuffled[0], promptB: shuffled[1] }
}

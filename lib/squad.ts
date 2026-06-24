export async function getDeviceFingerprint(): Promise<string> {
  const raw =
    navigator.userAgent +
    screen.width +
    'x' +
    screen.height +
    Intl.DateTimeFormat().resolvedOptions().timeZone
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
  return Array.from(new Uint8Array(buf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

export function getLocalSquad(): { squadId: string; squadCode: string } | null {
  try {
    return JSON.parse(localStorage.getItem('instigate_squad') ?? 'null')
  } catch {
    return null
  }
}

export function saveLocalSquad(squadId: string, squadCode: string) {
  try {
    localStorage.setItem('instigate_squad', JSON.stringify({ squadId, squadCode }))
  } catch {
    // localStorage blocked — squad code shown in UI as fallback
  }
}

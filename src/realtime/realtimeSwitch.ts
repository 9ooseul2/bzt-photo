import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '../config/supabase.ts'

/**
 * 실시간 함께 있기 끄기 스위치.
 * Supabase 표 site_flags 의 'realtime' 줄 enabled 를 false 로 바꾸면, 그다음 방명록 · 영상관에 들어오는 방문자부터
 * 다른 개구리가 안 보이고 혼자 보기가 된다 (방명록 쓰기 · 읽기 · 영상은 그대로). supabase/site_flags.sql 참고.
 * 표가 아직 없거나 확인이 안 되면 켜진 것으로 본다.
 */
const FLAG_URL = `${SUPABASE_URL}/rest/v1/site_flags?key=eq.realtime&select=enabled`
const TIMEOUT_MS = 3000

export async function isRealtimeEnabled(): Promise<boolean> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const response = await fetch(FLAG_URL, { headers: { apikey: SUPABASE_PUBLISHABLE_KEY }, signal: controller.signal })
    if (!response.ok) return true
    const rows: unknown = await response.json()
    if (!Array.isArray(rows) || rows.length === 0) return true
    const row = rows[0] as { enabled?: unknown }
    return row.enabled !== false
  } catch {
    return true
  } finally {
    window.clearTimeout(timer)
  }
}

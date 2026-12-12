// 예약 가능 시간 조회 (Vercel Serverless Function, CommonJS)
// POST /api/availability — n8n 통합 워크플로 [예약] 섹션이 코칭 시간에서
// 코치 구글 캘린더 불가 일정과 예약된 세션을 빼고 빈 시간만 돌려준다.
const N8N_URL = 'https://n8n-production-f002.up.railway.app/webhook/' + (process.env.N8N_WEBHOOK_PREFIX || '') + 'coach-availability';

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    const r = await fetch(N8N_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: '{}',
    });
    clearTimeout(timer);
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) return res.status(502).json({ error: '예약 가능 시간을 불러오지 못했어요.' });
    return res.status(200).json({ ok: true, calendarConnected: !!j.calendarConnected, days: Array.isArray(j.days) ? j.days : [] });
  } catch (e) {
    return res.status(502).json({ error: '예약 가능 시간을 불러오지 못했어요.' });
  }
};

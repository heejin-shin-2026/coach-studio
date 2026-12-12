// 챗봇 알림 조회 (Vercel Serverless Function, CommonJS)
// POST /api/notices — 고객 이메일로 미팅 안내·리마인드 알림을 조회한다.
// 알림은 n8n 통합 워크플로 [미팅] 섹션이 메일 발송과 함께 저장하고,
// 웹훅 coach-notices가 그 이메일의 알림만 돌려준다. 미트 링크는 포함하지 않는다.
const N8N_NOTICES_URL = 'https://n8n-production-f002.up.railway.app/webhook/' + (process.env.N8N_WEBHOOK_PREFIX || '') + 'coach-notices';

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const email = String((req.body ?? {}).email || '').slice(0, 100).trim();
  if (!email.includes('@')) return res.status(400).json({ error: '이메일을 확인해 주세요.' });

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    const r = await fetch(N8N_NOTICES_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ email }),
    });
    clearTimeout(timer);
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) return res.status(502).json({ error: '알림 조회에 실패했어요.' });
    return res.status(200).json({ ok: true, notices: Array.isArray(j.notices) ? j.notices : [] });
  } catch (e) {
    return res.status(502).json({ error: '알림 조회에 실패했어요.' });
  }
};

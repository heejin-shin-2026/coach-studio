// 미팅 안내·리마인드 등록 (Vercel Serverless Function, CommonJS)
// POST /api/meeting — 코치 콘솔에서 세션을 등록하면 n8n 통합 워크플로
// [미팅] 섹션(웹훅 coach-meeting)으로 전달한다. 안내 메일은 즉시,
// 리마인드(전날·1시간 전)와 노쇼 확인 메일은 n8n이 시간에 맞춰 보낸다.
// 고객에게 메일을 보내는 엔드포인트라 코치 비밀번호(COACH_PASSWORD 환경변수)로 잠근다.
const N8N_MEETING_URL = 'https://n8n-production-f002.up.railway.app/webhook/' + (process.env.N8N_WEBHOOK_PREFIX || '') + 'coach-meeting';

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const coachPassword = process.env.COACH_PASSWORD || '';
  if (!coachPassword) {
    return res.status(500).json({ error: '코치 비밀번호가 설정되지 않았어요. Vercel 환경변수 COACH_PASSWORD를 설정해 주세요.' });
  }
  const body = req.body ?? {};
  if (String(body.password || '') !== coachPassword) {
    return res.status(401).json({ error: '코치 비밀번호가 맞지 않아요.' });
  }

  const customerName = String(body.customerName || '').slice(0, 50).trim();
  const customerEmail = String(body.customerEmail || '').slice(0, 100).trim();
  const sessionAt = String(body.sessionAt || '');
  const meetLink = String(body.meetLink || '').slice(0, 300).trim();
  const productName = String(body.productName || '').slice(0, 100).trim();
  if (!customerName || !customerEmail.includes('@') || !sessionAt || isNaN(new Date(sessionAt).getTime())) {
    return res.status(400).json({ error: '고객 이름·이메일·세션 일시를 확인해 주세요.' });
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    const r = await fetch(N8N_MEETING_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ customerName, customerEmail, sessionAt, meetLink, productName }),
    });
    clearTimeout(timer);
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) {
      return res.status(502).json({ error: '미팅 등록에 실패했어요. 잠시 후 다시 시도해 주세요.' });
    }
    return res.status(200).json({ ok: true, when: j.when || '' });
  } catch (e) {
    return res.status(502).json({ error: '미팅 등록에 실패했어요. 잠시 후 다시 시도해 주세요.' });
  }
};

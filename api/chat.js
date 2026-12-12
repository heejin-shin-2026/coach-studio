// 채코치 홈페이지 챗봇 브리지 (Vercel Serverless Function, CommonJS)
// POST /api/chat — 고객 페이지 챗봇 메시지를 받아 n8n 채코치 챗봇 워크플로우
// ([크몽] 채코치 문의 챗봇)에 전달하고 최종 답을 동기 반환한다.
//
// 블루하우스 /api/web-chat.js와 같은 구조다. 차이점: 저장 단계가 없고,
// 보류 건은 n8n이 코치 메일(zzangparty@gmail.com)로 알린다.
// 안전 규칙: 가격 흥정·할인 요구·환불·결과 해석·진단 링크는 n8n이 자동 발송하지
// 않고 보류 + 코치 메일로 넘긴다. 이 브리지는 답만 전달한다.
const N8N_WEB_URL = 'https://n8n-production-f002.up.railway.app/webhook/' + (process.env.N8N_WEBHOOK_PREFIX || '') + 'kmong-chatbot';
const FALLBACK = '지금 확인이 어려워요. 잠시 후 다시 시도하거나, 크몽 상품 페이지에서 문의해 주세요.';

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const body = req.body ?? {};
  const text = String(body.message || '').trim();
  const sessionId = String(body.sessionId || 'web-anon').slice(0, 64);
  if (!text) return res.status(400).json({ error: '메시지를 입력해주세요.' });
  if (text.length > 500) return res.status(400).json({ error: '메시지가 너무 길어요. 500자 이내로 입력해주세요.' });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const r = await fetch(N8N_WEB_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userRequest: { utterance: text, user: { id: sessionId }, callbackUrl: '' } }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!r.ok) throw new Error('n8n HTTP ' + r.status);
    const j = await r.json();
    const answer = String(j.answer || '').trim();
    if (!answer) throw new Error('empty answer');
    return res.status(200).json({ answer, route: j.route || '', next: j.next || '' });
  } catch (e) {
    clearTimeout(timer);
    return res.status(200).json({ answer: FALLBACK, route: 'error', next: 'mail' });
  }
};

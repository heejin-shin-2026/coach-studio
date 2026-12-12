// 코칭 신청 접수 (Vercel Serverless Function, CommonJS)
// POST /api/booking-request — { customerName, customerEmail, slotStart }
// n8n 통합 워크플로 [예약] 섹션이 시간을 잡아두고 코치·고객에게 접수 메일을 보낸다.
// 확정은 코치가 관리콘솔에서 미팅을 등록할 때 이뤄진다.
const db = require('./_db');
const N8N_URL = 'https://n8n-production-f002.up.railway.app/webhook/' + (process.env.N8N_WEBHOOK_PREFIX || '') + 'coach-booking';

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const body = req.body ?? {};
  const customerName = String(body.customerName || '').slice(0, 50).trim();
  const customerEmail = String(body.customerEmail || '').slice(0, 100).trim();
  const slotStart = String(body.slotStart || '').slice(0, 40).trim();
  if (!customerName || !customerEmail.includes('@') || !slotStart) {
    return res.status(400).json({ ok: false, error: '이름·이메일·시간을 확인해 주세요.' });
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 28000);
    const r = await fetch(N8N_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ customerName, customerEmail, slotStart }),
    });
    clearTimeout(timer);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return res.status(502).json({ ok: false, error: '신청 접수에 실패했어요. 잠시 후 다시 시도해 주세요.' });
    const token = String(body.token || '');
    if (j.ok && token && db.configured()) {
      try {
        await db.updateWhere('token=eq.' + encodeURIComponent(token), {
          booking_id: j.bookingId || '', slot_start: slotStart,
          confirmed: !!j.confirmed, meet_link: j.meetLink || '',
          status: j.confirmed ? '예약 확정' : '예약 신청',
        });
      } catch (e) { /* 상태 저장 실패가 신청을 막지 않음 */ }
    }
    return res.status(200).json({ ok: !!j.ok, when: j.when || '', error: j.error || '', bookingId: j.bookingId || '', confirmed: !!j.confirmed, meetLink: j.meetLink || '' });
  } catch (e) {
    return res.status(502).json({ ok: false, error: '신청 접수에 실패했어요. 잠시 후 다시 시도해 주세요.' });
  }
};

// n8n 자동화 전용 고객 상태 갱신 (x-update-secret 헤더 필수)
// POST { bookingId | email, meetLink, confirmed, status }
const db = require('./_db');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  const secret = process.env.CUSTOMER_UPDATE_SECRET || '';
  if (!secret || req.headers['x-update-secret'] !== secret) {
    return res.status(401).json({ ok: false, error: '인증 실패' });
  }
  if (!db.configured()) return res.status(500).json({ ok: false, error: '저장소 미설정' });
  const b = req.body || {};
  const fields = {};
  if (b.meetLink !== undefined) fields.meet_link = String(b.meetLink || '');
  if (b.confirmed !== undefined) fields.confirmed = !!b.confirmed;
  if (b.status !== undefined) fields.status = String(b.status || '').slice(0, 50);
  if (b.paid !== undefined) fields.paid = !!b.paid;
  if (b.orderId !== undefined) fields.order_id = String(b.orderId || '');
  if (!Object.keys(fields).length) return res.status(400).json({ ok: false, error: '갱신할 내용이 없어요.' });
  let filter = '';
  if (b.bookingId) filter = 'booking_id=eq.' + encodeURIComponent(String(b.bookingId));
  else if (b.email) filter = 'email=eq.' + encodeURIComponent(String(b.email));
  else return res.status(400).json({ ok: false, error: 'bookingId나 email이 필요해요.' });
  const { status, json } = await db.updateWhere(filter, fields);
  return res.status(status >= 300 ? 502 : 200).json({ ok: status < 300, updated: Array.isArray(json) ? json.length : 0 });
};

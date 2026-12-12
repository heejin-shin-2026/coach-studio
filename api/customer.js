// 고객 전용 링크 상태 API
// GET  /api/customer?t=토큰            -> 고객 본인 상태
// POST {action:'create', password, name, email, product} -> 코치가 링크 발급
// POST {action:'survey', token, answers}                 -> 사전설문 저장
// POST {action:'list', password}                         -> 코치 콘솔 목록
const crypto = require('crypto');
const db = require('./_db');

function safeRow(r) {
  if (!r) return null;
  return {
    name: r.name, email: r.email, product: r.product, status: r.status,
    bookingId: r.booking_id, slotStart: r.slot_start, paid: !!r.paid,
    orderId: r.order_id, meetLink: r.meet_link, confirmed: !!r.confirmed,
    surveySubmitted: !!r.survey_submitted_at, createdAt: r.created_at,
  };
}

module.exports = async (req, res) => {
  if (!db.configured()) {
    return res.status(500).json({ ok: false, error: '고객 상태 저장소가 아직 설정되지 않았어요. SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 환경변수를 확인해 주세요.' });
  }
  if (req.method === 'GET') {
    const token = String((req.query && req.query.t) || '');
    if (!token) return res.status(400).json({ ok: false, error: '토큰이 없어요.' });
    const row = await db.getByToken(token);
    if (!row) return res.status(404).json({ ok: false, error: '링크를 찾을 수 없어요. 코치에게 새 링크를 요청해 주세요.' });
    return res.status(200).json({ ok: true, customer: safeRow(row) });
  }
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST만 가능해요.' });
  const b = req.body || {};
  const coachOk = process.env.COACH_PASSWORD && b.password === process.env.COACH_PASSWORD;

  if (b.action === 'create') {
    if (!process.env.COACH_PASSWORD) return res.status(500).json({ ok: false, error: 'COACH_PASSWORD 환경변수가 설정되지 않았어요.' });
    if (!coachOk) return res.status(401).json({ ok: false, error: '코치 비밀번호가 맞지 않아요.' });
    const name = String(b.name || '').slice(0, 50).trim();
    const email = String(b.email || '').slice(0, 100).trim();
    if (!name || !email.includes('@')) return res.status(400).json({ ok: false, error: '이름과 이메일을 확인해 주세요.' });
    const token = crypto.randomUUID().replace(/-/g, '') + crypto.randomBytes(8).toString('hex');
    const { status, json } = await db.insertCustomer({
      token, name, email, product: String(b.product || '').slice(0, 100), status: '링크 발급',
    });
    if (status >= 300) return res.status(502).json({ ok: false, error: '저장에 실패했어요. (' + status + ')' });
    return res.status(200).json({ ok: true, token, path: '/client.html?t=' + token });
  }

  if (b.action === 'survey') {
    const token = String(b.token || '');
    const row = token ? await db.getByToken(token) : null;
    if (!row) return res.status(404).json({ ok: false, error: '링크를 찾을 수 없어요.' });
    const { status } = await db.updateWhere('token=eq.' + encodeURIComponent(token), {
      survey: b.answers || {}, survey_submitted_at: new Date().toISOString(), status: '설문 제출',
    });
    if (status >= 300) return res.status(502).json({ ok: false, error: '설문 저장에 실패했어요.' });
    return res.status(200).json({ ok: true });
  }

  if (b.action === 'list') {
    if (!coachOk) return res.status(401).json({ ok: false, error: '코치 비밀번호가 맞지 않아요.' });
    const rows = await db.listCustomers(50);
    return res.status(200).json({ ok: true, customers: rows.map((r) => Object.assign(safeRow(r), { token: r.token })) });
  }

  return res.status(400).json({ ok: false, error: '알 수 없는 요청이에요.' });
};

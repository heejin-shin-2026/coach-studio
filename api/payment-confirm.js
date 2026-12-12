// 결제 승인 (Vercel Serverless Function, CommonJS)
// POST /api/payment-confirm — 토스 결제창에서 돌아온 success 요청을 승인한다.
// 1) 금액을 서버의 상품 가격표와 대조한다 (클라이언트 금액은 믿지 않는다).
// 2) TOSS_SECRET_KEY로 토스 승인 API를 호출한다.
// 3) 승인되면 주문을 n8n [채코치] 플랫폼 결제 주문 알림 워크플로에 전달한다
//    (코치에게 주문 메일 발송). 알림 실패가 고객의 결제 완료를 막지는 않는다.
const TOSS_CONFIRM_URL = 'https://api.tosspayments.com/v1/payments/confirm';
const db = require('./_db');
const N8N_ORDER_URL = 'https://n8n-production-f002.up.railway.app/webhook/' + (process.env.N8N_WEBHOOK_PREFIX || '') + 'coach-payment-order';
const PRODUCTS = {
  STANDARD: { price: 76000, name: 'STANDARD (버크만 진단 + 1시간 코칭 1회)' },
  DELUXE: { price: 126000, name: 'DELUXE (버크만 진단 + 총 2시간 코칭 2회)' },
  PREMIUM: { price: 170000, name: 'PREMIUM (버크만 진단 + 총 3시간 코칭 3회)' },
};

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const body = req.body ?? {};
  const paymentKey = String(body.paymentKey || '');
  const orderId = String(body.orderId || '');
  const amount = Number(body.amount || 0);
  const productId = String(body.productId || '');
  const customerName = String(body.customerName || '').slice(0, 50);
  const customerEmail = String(body.customerEmail || '').slice(0, 100);
  const customerPhone = String(body.customerPhone || '').slice(0, 20);
  if (!paymentKey || !orderId || !amount) return res.status(400).json({ error: '결제 정보가 부족합니다.' });
  const product = PRODUCTS[productId];
  if (!product) return res.status(400).json({ error: '알 수 없는 상품입니다.' });
  if (amount !== product.price) return res.status(400).json({ error: '결제 금액이 상품 가격과 다릅니다.' });

  const secretKey = process.env.TOSS_SECRET_KEY || '';
  if (!secretKey) return res.status(500).json({ error: '결제 시크릿 키가 설정되지 않았습니다.' });
  const testMode = secretKey.startsWith('test_');

  let confirmJson;
  try {
    const tossController = new AbortController();
    const tossTimer = setTimeout(() => tossController.abort(), 10000);
    const r = await fetch(TOSS_CONFIRM_URL, {
      method: 'POST',
      signal: tossController.signal,
      headers: {
        Authorization: 'Basic ' + Buffer.from(secretKey + ':').toString('base64'),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ paymentKey, orderId, amount }),
    });
    clearTimeout(tossTimer);
    confirmJson = await r.json().catch(() => ({}));
    if (!r.ok) {
      return res.status(502).json({ error: '결제 승인에 실패했습니다.', detail: confirmJson.message || ('토스 오류 ' + r.status) });
    }
  } catch (e) {
    return res.status(502).json({ error: '결제 승인 요청에 실패했습니다.' });
  }

  let notifyOk = false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const nr = await fetch(N8N_ORDER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId, productId, productName: product.name, amount,
        method: 'CARD', customerName, customerEmail, customerPhone, bookingId: String(body.bookingId || '').slice(0, 60),
        paymentKey, paidAt: confirmJson.approvedAt || new Date().toISOString(), testMode,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    notifyOk = nr.ok;
  } catch (e) {
    notifyOk = false;
  }

  const token = String(body.token || '');
  if (token && db.configured()) {
    try {
      await db.updateWhere('token=eq.' + encodeURIComponent(token), {
        paid: true, order_id: orderId, status: '결제 완료',
      });
    } catch (e) { /* 상태 저장 실패가 결제를 막지 않음 */ }
  }
  return res.status(200).json({ ok: true, orderId, productName: product.name, amount, testMode, notifyOk });
};

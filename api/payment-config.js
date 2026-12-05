// 결제 설정 조회 (Vercel Serverless Function, CommonJS)
// GET /api/payment-config — 토스페이먼츠 클라이언트 키(공개용)와 상품 목록을 돌려준다.
// 시크릿 키는 이 함수에서 절대 내보내지 않는다.
const PRODUCTS = [
  { id: 'STANDARD', name: 'STANDARD', price: 76000, desc: '버크만 진단 + 1시간 코칭 1회 + 33페이지 맞춤 리포트' },
  { id: 'DELUXE', name: 'DELUXE', price: 126000, desc: '버크만 진단 + 총 2시간 코칭 2회 + 33페이지 맞춤 리포트' },
  { id: 'PREMIUM', name: 'PREMIUM', price: 170000, desc: '버크만 진단 + 총 3시간 코칭 3회 + 33페이지 맞춤 리포트' },
];

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET only' });
  const clientKey = process.env.TOSS_CLIENT_KEY || '';
  return res.status(200).json({ configured: Boolean(clientKey), clientKey, products: PRODUCTS });
};

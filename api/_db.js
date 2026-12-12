// Supabase REST helper (service role, server-side only)
const URL_BASE = process.env.SUPABASE_URL || '';
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

function configured() { return !!(URL_BASE && KEY); }

async function rest(method, path, body, extraHeaders) {
  const r = await fetch(URL_BASE + '/rest/v1/' + path, {
    method,
    headers: Object.assign({
      apikey: KEY,
      Authorization: 'Bearer ' + KEY,
      'Content-Type': 'application/json',
    }, extraHeaders || {}),
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* empty */ }
  return { status: r.status, json };
}

async function insertCustomer(row) {
  return rest('POST', 'coach_customers', row, { Prefer: 'return=representation' });
}

async function getByToken(token) {
  const { status, json } = await rest('GET',
    'coach_customers?token=eq.' + encodeURIComponent(token) + '&select=*');
  if (status !== 200 || !Array.isArray(json) || !json.length) return null;
  return json[0];
}

async function updateWhere(filter, fields) {
  fields.updated_at = new Date().toISOString();
  return rest('PATCH', 'coach_customers?' + filter, fields, { Prefer: 'return=representation' });
}

async function listCustomers(limit) {
  const { status, json } = await rest('GET',
    'coach_customers?select=*&order=created_at.desc&limit=' + (limit || 50));
  return status === 200 && Array.isArray(json) ? json : [];
}

module.exports = { configured, insertCustomer, getByToken, updateWhere, listCustomers };

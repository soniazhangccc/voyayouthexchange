const RECIPIENTS = [
  'sonia@voyayouthexchange.com',
  'eric@voyayouthexchange.com'
];
const SENDER = 'website@mail.voyayouthexchange.com';
const ALLOWED_ORIGINS = new Set([
  'https://voyayouthexchange.com',
  'https://www.voyayouthexchange.com',
  'https://api.voyayouthexchange.com',
  'https://voyayouthexchange.soniazhang777.workers.dev'
]);

function corsHeaders(origin, requestOrigin) {
  const headers = { 'Cache-Control': 'no-store', 'Vary': 'Origin' };
  const allowed = origin && (ALLOWED_ORIGINS.has(origin) || origin === requestOrigin);
  if (allowed) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
  }
  return { headers, allowed: Boolean(allowed) };
}

function jsonResponse(body, status, origin, requestOrigin) {
  const { headers } = corsHeaders(origin, requestOrigin);
  return Response.json(body, { status, headers });
}

function validEmail(value) {
  return value.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value);
}

function validPhone(value) {
  const digits = value.replace(/\D/g, '');
  return /^[+()0-9 .-]{6,30}$/.test(value) && digits.length >= 7 && digits.length <= 15;
}

function validWechat(value) {
  return /^[A-Za-z0-9_-]{5,30}$/.test(value) && /[A-Za-z]/.test(value);
}

async function submitInquiry(request, env, origin, requestOrigin) {
  if (origin && !(ALLOWED_ORIGINS.has(origin) || origin === requestOrigin)) {
    return jsonResponse({ success: false, error: 'invalid_origin' }, 403, origin, requestOrigin);
  }

  const contentLength = Number(request.headers.get('Content-Length') || 0);
  if (contentLength > 10000) {
    return jsonResponse({ success: false, error: 'request_too_large' }, 413, origin, requestOrigin);
  }

  let data;
  try {
    const raw = await request.text();
    if (raw.length > 10000) {
      return jsonResponse({ success: false, error: 'request_too_large' }, 413, origin, requestOrigin);
    }
    data = JSON.parse(raw);
  } catch {
    return jsonResponse({ success: false, error: 'invalid_request' }, 400, origin, requestOrigin);
  }

  const email = typeof data.email === 'string' ? data.email.trim() : '';
  const phone = typeof data.phone === 'string' ? data.phone.trim() : '';
  const message = typeof data.message === 'string' ? data.message.trim() : '';
  const website = typeof data.website === 'string' ? data.website.trim() : '';

  // Quietly discard automated submissions caught by the hidden honeypot.
  if (website) return jsonResponse({ success: true }, 200, origin, requestOrigin);
  const isWechat = !validPhone(phone) && validWechat(phone);
  if (!validEmail(email) || (!validPhone(phone) && !isWechat)) {
    return jsonResponse({ success: false, error: 'email_and_contact_required' }, 400, origin, requestOrigin);
  }
  if (message.length > 2000) {
    return jsonResponse({ success: false, error: 'message_too_long' }, 400, origin, requestOrigin);
  }
  if (!env.EMAIL || typeof env.EMAIL.send !== 'function') {
    return jsonResponse({ success: false, error: 'email_service_unavailable' }, 503, origin, requestOrigin);
  }

  const contactLabel = isWechat ? 'WeChat ID / 微信号' : 'Phone / 电话';
  const text = [
    'New inquiry from the Voya Youth Exchange website',
    '',
    `Email: ${email}`,
    `Contact method: ${contactLabel}`,
    `${isWechat ? 'WeChat ID' : 'Phone'}: ${phone}`,
    '',
    'Question / notes:',
    message || '(not provided)'
  ].join('\n');

  try {
    await env.EMAIL.send({
      to: RECIPIENTS,
      from: SENDER,
      replyTo: email,
      subject: 'New Voya website inquiry / 网站咨询',
      text
    });
    return jsonResponse({ success: true }, 200, origin, requestOrigin);
  } catch (error) {
    const detail = String(error?.message || 'unknown')
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]')
      .replace(/\+?\d[\d\s().-]{5,}\d/g, '[phone]')
      .slice(0, 160);
    console.error('inquiry_email_send_failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
      code: typeof error?.code === 'string' ? error.code : null,
      detail
    });
    return jsonResponse({ success: false, error: 'email_not_sent' }, 502, origin, requestOrigin);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/inquiry') {
      const origin = request.headers.get('Origin');
      if (request.method === 'OPTIONS') {
        const { headers } = corsHeaders(origin, url.origin);
        return new Response(null, { status: 204, headers });
      }
      if (request.method !== 'POST') {
        return jsonResponse({ success: false, error: 'method_not_allowed' }, 405, origin, url.origin);
      }
      return submitInquiry(request, env, origin, url.origin);
    }
    return env.ASSETS.fetch(request);
  }
};

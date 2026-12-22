const RECIPIENTS = [
  'sonia@voyayouthexchange.com',
  'eric@voyayouthexchange.com'
];
const SENDER = 'website@mail.voyayouthexchange.com';

function jsonResponse(body, status = 200) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' }
  });
}

function validEmail(value) {
  return value.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value);
}

function validPhone(value) {
  const digits = value.replace(/\D/g, '');
  return /^[+()0-9 .-]{6,30}$/.test(value) && digits.length >= 7 && digits.length <= 15;
}

async function submitInquiry(request, env) {
  const requestUrl = new URL(request.url);
  const origin = request.headers.get('Origin');
  if (origin && origin !== requestUrl.origin) {
    return jsonResponse({ success: false, error: 'invalid_origin' }, 403);
  }

  const contentLength = Number(request.headers.get('Content-Length') || 0);
  if (contentLength > 10000) {
    return jsonResponse({ success: false, error: 'request_too_large' }, 413);
  }

  let data;
  try {
    const raw = await request.text();
    if (raw.length > 10000) {
      return jsonResponse({ success: false, error: 'request_too_large' }, 413);
    }
    data = JSON.parse(raw);
  } catch {
    return jsonResponse({ success: false, error: 'invalid_request' }, 400);
  }

  const email = typeof data.email === 'string' ? data.email.trim() : '';
  const phone = typeof data.phone === 'string' ? data.phone.trim() : '';
  const message = typeof data.message === 'string' ? data.message.trim() : '';
  const website = typeof data.website === 'string' ? data.website.trim() : '';

  // Quietly discard automated submissions caught by the hidden honeypot.
  if (website) return jsonResponse({ success: true });
  if (!validEmail(email) || !validPhone(phone)) {
    return jsonResponse({ success: false, error: 'email_and_phone_required' }, 400);
  }
  if (message.length > 2000) {
    return jsonResponse({ success: false, error: 'message_too_long' }, 400);
  }
  if (!env.EMAIL || typeof env.EMAIL.send !== 'function') {
    return jsonResponse({ success: false, error: 'email_service_unavailable' }, 503);
  }

  const text = [
    'New inquiry from the Voya Youth Exchange website',
    '',
    `Email: ${email}`,
    `Phone: ${phone}`,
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
    return jsonResponse({ success: true });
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
    return jsonResponse({ success: false, error: 'email_not_sent' }, 502);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/inquiry') {
      if (request.method !== 'POST') {
        return jsonResponse({ success: false, error: 'method_not_allowed' }, 405);
      }
      return submitInquiry(request, env);
    }
    return env.ASSETS.fetch(request);
  }
};

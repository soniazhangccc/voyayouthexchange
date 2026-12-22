const RECIPIENTS = [
  'sonia@voyayouthexchange.com',
  'eric@voyayouthexchange.com'
];
const SENDER = 'website@mail.voyayouthexchange.com';
const EMAIL_API = 'https://api.cloudflare.com/client/v4/accounts';

function reply(body, status = 200) {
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

export async function onRequestPost({ request, env }) {
  const requestUrl = new URL(request.url);
  const origin = request.headers.get('Origin');
  if (origin && origin !== requestUrl.origin) {
    return reply({ success: false, error: 'invalid_origin' }, 403);
  }

  const size = Number(request.headers.get('Content-Length') || 0);
  if (size > 10000) return reply({ success: false, error: 'request_too_large' }, 413);

  let data;
  try {
    if ((request.headers.get('Content-Type') || '').includes('application/json')) {
      data = await request.json();
    } else {
      data = Object.fromEntries(await request.formData());
    }
  } catch {
    return reply({ success: false, error: 'invalid_request' }, 400);
  }

  const email = typeof data.email === 'string' ? data.email.trim() : '';
  const phone = typeof data.phone === 'string' ? data.phone.trim() : '';
  const message = typeof data.message === 'string' ? data.message.trim() : '';
  const website = typeof data.website === 'string' ? data.website.trim() : '';

  // Quietly discard automated submissions caught by the hidden honeypot.
  if (website) return reply({ success: true });
  if (!validEmail(email) || !validPhone(phone)) {
    return reply({ success: false, error: 'email_and_phone_required' }, 400);
  }
  if (message.length > 2000) {
    return reply({ success: false, error: 'message_too_long' }, 400);
  }

  const accountId = env.CF_ACCOUNT_ID;
  const apiToken = env.CF_EMAIL_SENDING_API_TOKEN;
  if (!accountId || !apiToken) {
    return reply({ success: false, error: 'email_service_unavailable' }, 503);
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
    const response = await fetch(`${EMAIL_API}/${encodeURIComponent(accountId)}/email/sending/send`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        to: RECIPIENTS,
        from: { address: SENDER, name: 'Voya Website Inquiry' },
        reply_to: email,
        subject: 'New Voya website inquiry / 网站咨询',
        text
      })
    });

    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success) {
      return reply({ success: false, error: 'email_not_sent' }, 502);
    }
    return reply({ success: true });
  } catch {
    return reply({ success: false, error: 'email_not_sent' }, 502);
  }
}

export async function onRequest() {
  return reply({ success: false, error: 'method_not_allowed' }, 405);
}

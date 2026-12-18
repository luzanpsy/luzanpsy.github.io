const json = (body, status, origin) => new Response(JSON.stringify(body), {
  status,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  }
});

const clean = (value, maxLength) => String(value || "").trim().slice(0, maxLength);

async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function verifyTurnstile(token, ip, secret) {
  const body = new FormData();
  body.append("secret", secret);
  body.append("response", token);
  if (ip) body.append("remoteip", ip);
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body
  });
  const result = await response.json();
  return result.success === true;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = env.ALLOWED_ORIGIN;

    if (request.method === "OPTIONS") {
      if (origin !== allowedOrigin) return new Response(null, { status: 403 });
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": allowedOrigin,
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400"
        }
      });
    }

    if (request.method !== "POST" || origin !== allowedOrigin) {
      return json({ ok: false }, 403, allowedOrigin);
    }

    const contentLength = Number(request.headers.get("Content-Length") || 0);
    if (contentLength > 12000) return json({ ok: false }, 413, allowedOrigin);

    let data;
    try {
      data = await request.json();
    } catch {
      return json({ ok: false }, 400, allowedOrigin);
    }

    if (clean(data.website, 200) || Number(data.elapsedMs) < 4000) {
      return json({ ok: false }, 400, allowedOrigin);
    }

    const name = clean(data.name, 100);
    const age = clean(data.age, 3);
    const clientRequest = clean(data.request, 2000);
    const contact = clean(data.contact, 200);
    const ageNumber = Number(age);
    if (!name || !clientRequest || !contact || !Number.isInteger(ageNumber) || ageNumber < 18 || ageNumber > 100) {
      return json({ ok: false }, 400, allowedOrigin);
    }

    const ip = request.headers.get("CF-Connecting-IP") || "";
    const verified = await verifyTurnstile(
      clean(data.turnstileToken, 3000),
      ip,
      env.TURNSTILE_SECRET_KEY
    );
    if (!verified) return json({ ok: false }, 403, allowedOrigin);

    if (env.LEADS_KV) {
      const ipKey = `rate:${await sha256(ip || "unknown")}`;
      const rate = Number(await env.LEADS_KV.get(ipKey) || 0);
      if (rate >= 3) return json({ ok: false }, 429, allowedOrigin);
      await env.LEADS_KV.put(ipKey, String(rate + 1), { expirationTtl: 3600 });

      const duplicateKey = `duplicate:${await sha256(`${contact.toLowerCase()}|${clientRequest.toLowerCase()}`)}`;
      if (await env.LEADS_KV.get(duplicateKey)) return json({ ok: false }, 409, allowedOrigin);
      await env.LEADS_KV.put(duplicateKey, "1", { expirationTtl: 604800 });
    }

    const sheetsResponse = await fetch(env.SHEETS_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json;charset=UTF-8" },
      body: JSON.stringify({
        secret: env.SHEETS_WEBHOOK_SECRET,
        createdAt: new Date().toISOString(),
        name,
        age,
        request: clientRequest,
        contact,
        verification: "Turnstile: пройдена"
      })
    });

    if (!sheetsResponse.ok) {
      return json({ ok: false }, 502, allowedOrigin);
    }
    const sheetsResult = await sheetsResponse.json().catch(() => ({ ok: false }));
    if (sheetsResult.ok !== true) return json({ ok: false }, 502, allowedOrigin);
    return json({ ok: true }, 200, allowedOrigin);
  }
};


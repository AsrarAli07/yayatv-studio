// Cloudflare Worker: keeps your Gemini key secret and writes the script.
// Deploy on Cloudflare (free). Set these in Settings → Variables and Secrets:
//   GEMINI_API_KEY  (secret)  your free Gemini key
//   ALLOWED_ORIGIN  (text)    https://<your-github-username>.github.io
//   GEMINI_MODEL    (text, optional) default: gemini-2.0-flash

const DAILY_LIMIT_PER_IP = 20; // best-effort limit per visitor per day
const usage = new Map();      // resets when the worker restarts (good enough for a free demo)

function corsHeaders(origin, allowed) {
  const ok = allowed.includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : allowed[0] || '',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean);
    const cors = corsHeaders(origin, allowed);

    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'POST') return json({ error: 'Use POST' }, 405, cors);
    if (!allowed.includes(origin)) return json({ error: 'This website is not allowed to use the service.' }, 403, cors);

    // simple daily limit per visitor
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const day = new Date().toISOString().slice(0, 10);
    const key = `${ip}:${day}`;
    const count = usage.get(key) || 0;
    if (count >= DAILY_LIMIT_PER_IP) {
      return json({ error: 'Daily free limit reached for this visitor. Please try again tomorrow.' }, 429, cors);
    }

    let body;
    try { body = await request.json(); } catch { return json({ error: 'Bad request' }, 400, cors); }
    const idea = String(body.idea || '').slice(0, 300);
    const lang = body.lang === 'hi' ? 'Hindi' : 'English';
    const seconds = Math.min(600, Math.max(30, Number(body.seconds) || 60));
    const lineCount = Math.max(6, Math.round(seconds / 5));
    if (!idea.trim()) return json({ error: 'Please write an idea.' }, 400, cors);

    const prompt = `You write short scripts for kids' animated videos.
Reply with JSON only, in this shape: {"lines":[{"speaker":"narrator|rabbit|lion|elephant|parrot","text":"..."}]}
Rules:
- About ${lineCount} lines in total.
- Write all dialogue in ${lang}, with simple, short, child-friendly sentences.
- Use the speakers listed above only. The narrator guides the story.
- Keep it positive, safe, and educational. No scary content.
- Story idea: ${idea}`;

    const model = env.GEMINI_MODEL || 'gemini-2.0-flash';
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.8 },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      const msg = (data.error && data.error.message) || 'Gemini request failed';
      return json({ error: msg }, 502, cors);
    }
    let parsed;
    try {
      const text = data.candidates[0].content.parts[0].text;
      parsed = JSON.parse(text);
    } catch {
      return json({ error: 'Could not read the AI reply. Please try again.' }, 502, cors);
    }
    const allowedSpeakers = ['narrator', 'rabbit', 'lion', 'elephant', 'parrot'];
    const lines = (parsed.lines || [])
      .filter((l) => l && l.text)
      .map((l) => ({
        speaker: allowedSpeakers.includes(l.speaker) ? l.speaker : 'narrator',
        text: String(l.text).slice(0, 300),
      }));
    if (!lines.length) return json({ error: 'The script came back empty. Please try again.' }, 502, cors);

    usage.set(key, count + 1);
    return json({ lines }, 200, cors);
  },
};

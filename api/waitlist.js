// Receives the "Notify Me" signups from the course pages and passes them on to the Zapier
// workflow "LLA Course Waitlist Signup", which files them in ActiveCampaign.
//
// The Zapier address is kept in the Vercel environment variable WAITLIST_HOOK_URL
// (Vercel > lla-site > Settings > Environment Variables). It is never written in the site
// code and never reaches the visitor's browser. To switch to a different Zapier address,
// change that variable and redeploy. Nothing in this file needs to change.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readBody(req) {
  let b;
  try { b = req.body; } catch (e) { return {}; }
  if (b && typeof b === 'object' && !Buffer.isBuffer(b)) return b;
  const text = Buffer.isBuffer(b) ? b.toString('utf8') : typeof b === 'string' ? b : '';
  if (!text) return {};
  try { const j = JSON.parse(text); if (j && typeof j === 'object') return j; } catch (e) {}
  return Object.fromEntries(new URLSearchParams(text));
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false });
  }

  // Only accept signups sent from this site's own pages.
  const origin = req.headers.origin;
  if (origin) {
    let from = '';
    try { from = new URL(origin).host; } catch (e) {}
    const here = req.headers['x-forwarded-host'] || req.headers.host;
    if (from !== here) return res.status(403).json({ ok: false });
  }

  const body = readBody(req);
  const email = String(body.email || '').trim().toLowerCase();
  const course = Number(body.course);
  const page = String(body.page || '').slice(0, 200);

  // `website` is a hidden field real visitors never fill in. Answer as if it worked and drop it.
  if (String(body.website || '') !== '') return res.status(200).json({ ok: true });
  if (!EMAIL.test(email) || email.length > 200) return res.status(400).json({ ok: false, error: 'invalid-email' });
  if (!Number.isInteger(course) || course < 1 || course > 9) return res.status(400).json({ ok: false, error: 'invalid-course' });

  const hook = process.env.WAITLIST_HOOK_URL;
  if (!hook) {
    console.error('waitlist: WAITLIST_HOOK_URL is not set, so the signup was not passed on');
    return res.status(503).json({ ok: false });
  }

  try {
    const r = await fetch(hook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, course: String(course), website: '', page }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) throw new Error('Zapier answered ' + r.status);
  } catch (e) {
    console.error('waitlist: the signup could not be passed on to Zapier:', e.message);
    return res.status(502).json({ ok: false });
  }

  return res.status(200).json({ ok: true });
};

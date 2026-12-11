import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const app = express();
const port = Number(process.env.PORT || 3001);
const appOrigin = process.env.APP_ORIGIN || 'http://127.0.0.1:5174';
const production = process.env.NODE_ENV === 'production';
const sessionSecret = process.env.SESSION_SECRET;

if (production && (!sessionSecret || sessionSecret.length < 32)) {
  throw new Error('Set SESSION_SECRET to a random value of at least 32 characters in production.');
}
if (!sessionSecret) console.warn('OAuth dev mode: set SESSION_SECRET in .env before deployment.');

app.set('trust proxy', 1);
app.use(express.json());
app.use(session({
  name: 'scholars.sid',
  secret: sessionSecret || randomBytes(48).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: production,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  },
}));

const providers = {
  google: {
    ready: () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    clientId: () => process.env.GOOGLE_CLIENT_ID,
    clientSecret: () => process.env.GOOGLE_CLIENT_SECRET,
    authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
    token: 'https://oauth2.googleapis.com/token',
    scopes: ['openid', 'email', 'profile'],
  },
  facebook: {
    ready: () => Boolean(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET),
    clientId: () => process.env.FACEBOOK_APP_ID,
    clientSecret: () => process.env.FACEBOOK_APP_SECRET,
    authorize: `https://www.facebook.com/${process.env.META_GRAPH_VERSION || 'v27.0'}/dialog/oauth`,
    token: `https://graph.facebook.com/${process.env.META_GRAPH_VERSION || 'v27.0'}/oauth/access_token`,
    scopes: ['email', 'public_profile'],
  },
  x: {
    ready: () => Boolean(process.env.X_CLIENT_ID && process.env.X_CLIENT_SECRET),
    clientId: () => process.env.X_CLIENT_ID,
    clientSecret: () => process.env.X_CLIENT_SECRET || '',
    authorize: 'https://x.com/i/oauth2/authorize',
    token: 'https://api.x.com/2/oauth2/token',
    scopes: ['users.read'],
  },
};

const callbackUri = (provider) => new URL(`/auth/${provider}/callback`, appOrigin).toString();
const base64url = (value) => Buffer.from(value).toString('base64url');
const randomToken = (size = 32) => randomBytes(size).toString('base64url');
const pkceChallenge = (verifier) => createHash('sha256').update(verifier).digest('base64url');
const equalState = (left, right) => {
  if (typeof left !== 'string' || typeof right !== 'string') return false;
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
};

async function fetchJson(url, options) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Provider request failed (${response.status}).`);
  return data;
}

app.get('/auth/health', (_req, res) => res.json({ ok: true }));
app.get('/auth/me', (req, res) => res.json({ user: req.session.user || null }));
app.post('/auth/logout', (req, res) => req.session.destroy(() => {
  res.clearCookie('scholars.sid', { httpOnly: true, sameSite: 'lax', secure: production });
  res.status(204).end();
}));

app.get('/auth/:provider', (req, res, next) => {
  const { provider } = req.params;
  const config = providers[provider];
  if (!config) return res.status(404).send('Unknown sign-in provider.');
  if (!config.ready()) return res.status(503).send(`${provider} sign-in is not configured. Add its credentials to the server .env file.`);

  const state = randomToken();
  const verifier = randomToken(48);
  req.session.oauthFlow = { provider, state, verifier, createdAt: Date.now() };
  const url = new URL(config.authorize);
  url.search = new URLSearchParams({
    client_id: config.clientId(),
    redirect_uri: callbackUri(provider),
    response_type: 'code',
    scope: config.scopes.join(' '),
    state,
    ...(provider !== 'facebook' ? { code_challenge: pkceChallenge(verifier), code_challenge_method: 'S256' } : {}),
  }).toString();
  req.session.save((error) => error ? next(error) : res.redirect(url.toString()));
});

app.get('/auth/:provider/callback', async (req, res) => {
  const { provider } = req.params;
  const config = providers[provider];
  const flow = req.session.oauthFlow;
  delete req.session.oauthFlow;
  const fail = () => res.redirect(`${appOrigin}/?oauth_error=sign_in_failed`);

  if (!config || !flow || flow.provider !== provider || Date.now() - flow.createdAt > 10 * 60 * 1000 || !equalState(flow.state, req.query.state)) return fail();
  if (req.query.error || typeof req.query.code !== 'string') return fail();

  try {
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code: req.query.code,
      redirect_uri: callbackUri(provider),
      ...(provider !== 'facebook' ? { code_verifier: flow.verifier } : {}),
    });
    const headers = { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' };
    if (provider === 'x' && config.clientSecret()) {
      headers.Authorization = `Basic ${Buffer.from(`${config.clientId()}:${config.clientSecret()}`).toString('base64')}`;
    } else {
      body.set('client_id', config.clientId());
      if (provider !== 'x') body.set('client_secret', config.clientSecret());
    }
    const tokens = await fetchJson(config.token, { method: 'POST', headers, body });
    if (!tokens.access_token) throw new Error('Provider did not return an access token.');

    let user;
    if (provider === 'google') {
      const info = await fetchJson('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: `Bearer ${tokens.access_token}` } });
      if (!info.sub || !info.email || info.email_verified !== true) throw new Error('Google did not return a verified email.');
      user = { provider, providerId: info.sub, name: info.name || info.email, email: info.email.toLowerCase(), picture: info.picture || null };
    } else if (provider === 'facebook') {
      const graph = new URL(`https://graph.facebook.com/${process.env.META_GRAPH_VERSION || 'v27.0'}/me`);
      graph.search = new URLSearchParams({ fields: 'id,name,email', access_token: tokens.access_token }).toString();
      const info = await fetchJson(graph, {});
      if (!info.id) throw new Error('Facebook did not return an account ID.');
      user = { provider, providerId: info.id, name: info.name || 'Student', email: info.email?.toLowerCase() || null, picture: null };
    } else {
      const info = await fetchJson('https://api.x.com/2/users/me?user.fields=profile_image_url', { headers: { Authorization: `Bearer ${tokens.access_token}` } });
      if (!info.data?.id) throw new Error('X did not return an account ID.');
      user = { provider, providerId: info.data.id, name: info.data.name || info.data.username || 'Student', email: null, username: info.data.username || null, picture: info.data.profile_image_url || null };
    }

    req.session.regenerate((error) => {
      if (error) return res.redirect(`${appOrigin}/?oauth_error=sign_in_failed`);
      req.session.user = user;
      req.session.save((saveError) => saveError ? res.redirect(`${appOrigin}/?oauth_error=sign_in_failed`) : res.redirect(`${appOrigin}/?oauth=success`));
    });
  } catch (error) {
    console.error(`${provider} OAuth callback failed:`, error.message);
    fail();
  }
});

app.listen(port, '127.0.0.1', () => {
  console.log(`Scholars Track OAuth server listening at http://127.0.0.1:${port}`);
  console.log(`Provider callback origin: ${appOrigin}`);
});

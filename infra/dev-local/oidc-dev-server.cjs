const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const port = Number(process.env.PORT ?? '8091');
const issuer = process.env.AUTH_ISSUER_URI ?? process.env.ERP_OIDC_ISSUER ?? `http://localhost:${port}`;
const audience = process.env.AUTH_AUDIENCE ?? process.env.ERP_OIDC_AUDIENCE ?? 'erp-local-api';
const actorId = process.env.ERP_SEED_ACTOR_ID ?? '00000000-0000-4000-8000-000000000001';
const outDir = path.join(__dirname, '.dev-local');
const privatePath = path.join(outDir, 'private.pem');
const publicPath = path.join(outDir, 'public.pem');
const jwksPath = path.join(outDir, 'jwks.json');
const tokenPath = path.join(outDir, 'token.txt');
const kid = 'erp-dev-local-1';

function ensureLocalIssuer(value) {
  const url = new URL(value);
  if (!['localhost', '127.0.0.1'].includes(url.hostname)) {
    throw new Error('Solo se permite issuer localhost para desarrollo local.');
  }
  return url;
}

function base64url(input) {
  return Buffer.from(input).toString('base64url');
}

function readOrCreateKeys() {
  fs.mkdirSync(outDir, { recursive: true, mode: 0o700 });
  try {
    return {
      privateKey: crypto.createPrivateKey(fs.readFileSync(privatePath, 'utf8')),
      publicKey: crypto.createPublicKey(fs.readFileSync(publicPath, 'utf8')),
    };
  } catch (error) {
    if (!error || error.code !== 'ENOENT') throw error;
  }

  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const privatePem = privateKey.export({ type: 'pkcs8', format: 'pem' });
  const publicPem = publicKey.export({ type: 'spki', format: 'pem' });

  try {
    fs.writeFileSync(privatePath, privatePem, { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (!error || error.code !== 'EEXIST') throw error;
  }
  try {
    fs.writeFileSync(publicPath, publicPem, { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (!error || error.code !== 'EEXIST') throw error;
  }

  return {
    privateKey: crypto.createPrivateKey(fs.readFileSync(privatePath, 'utf8')),
    publicKey: crypto.createPublicKey(fs.readFileSync(publicPath, 'utf8')),
  };
}

function jwks(publicKey) {
  const jwk = publicKey.export({ format: 'jwk' });
  return { keys: [{ ...jwk, use: 'sig', alg: 'RS256', kid }] };
}

function signJwt(privateKey) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT', kid };
  const payload = {
    iss: issuer,
    aud: audience,
    sub: actorId,
    iat: now,
    nbf: now,
    exp: now + 7 * 24 * 60 * 60,
    scope: 'erp.local',
  };
  const encoded = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(payload))}`;
  const signature = crypto.sign('RSA-SHA256', Buffer.from(encoded), privateKey);
  return `${encoded}.${signature.toString('base64url')}`;
}

function writeToken(privateKey) {
  const token = signJwt(privateKey);
  fs.writeFileSync(tokenPath, `${token}\n`, { mode: 0o600 });
  return token;
}

function startServer(publicJwkSet) {
  const issuerUrl = ensureLocalIssuer(issuer);
  const config = {
    issuer,
    jwks_uri: `${issuer}/jwks.json`,
    authorization_endpoint: `${issuer}/authorize`,
    token_endpoint: `${issuer}/token`,
    response_types_supported: ['code'],
    subject_types_supported: ['public'],
    id_token_signing_alg_values_supported: ['RS256'],
  };
  const server = http.createServer((req, res) => {
    if (req.url === '/.well-known/openid-configuration') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(config));
      return;
    }
    if (req.url === '/jwks.json') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(publicJwkSet));
      return;
    }
    res.writeHead(404, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: 'not_found' }));
  });

  server.listen(port, issuerUrl.hostname, () => {
    console.log(`OIDC local listo en ${issuer}`);
    console.log(`JWKS: ${issuer}/jwks.json`);
    console.log(`Token local: ${tokenPath}`);
  });
}

function main() {
  ensureLocalIssuer(issuer);
  const { privateKey, publicKey } = readOrCreateKeys();
  const publicJwkSet = jwks(publicKey);
  fs.writeFileSync(jwksPath, JSON.stringify(publicJwkSet, null, 2), { mode: 0o600 });
  const token = writeToken(privateKey);
  console.log(`Token local guardado en ${tokenPath}`);
  console.log(token);
  if (process.argv.includes('--token-only')) return;
  startServer(publicJwkSet);
}

main();

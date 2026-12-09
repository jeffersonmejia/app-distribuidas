//SOLID: SRP - ESTE SCRIPT GENERA UN EMISOR OIDC LOCAL Y UN JWT DE PRUEBA SOLO PARA DESARROLLO.
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const issuer = process.env.AUTH_ISSUER_URI || 'http://localhost:9000';
const audience = process.env.AUTH_AUDIENCE || 'erp-local-api';
const port = Number(new URL(issuer).port || 9000);
const actorId = process.env.DEV_ACTOR_ID || '00000000-0000-4000-8000-000000000001';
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
  fs.mkdirSync(outDir, { recursive: true });
  if (fs.existsSync(privatePath) && fs.existsSync(publicPath)) {
    return {
      privateKey: crypto.createPrivateKey(fs.readFileSync(privatePath, 'utf8')),
      publicKey: crypto.createPublicKey(fs.readFileSync(publicPath, 'utf8')),
    };
  }
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  fs.writeFileSync(privatePath, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 });
  fs.writeFileSync(publicPath, publicKey.export({ type: 'spki', format: 'pem' }));
  return { privateKey, publicKey };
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
  server.listen(port, '127.0.0.1', () => {
    console.log(`OIDC local listo en ${issuer}`);
    console.log(`JWKS: ${issuer}/jwks.json`);
    console.log(`Token guardado en: ${tokenPath}`);
    console.log('SOLO DESARROLLO. No usar en producción.');
  });
  return server;
}

function main() {
  ensureLocalIssuer(issuer);
  const tokenOnly = process.argv.includes('--token-only');
  const { privateKey, publicKey } = readOrCreateKeys();
  const publicJwkSet = jwks(publicKey);
  fs.writeFileSync(jwksPath, JSON.stringify(publicJwkSet, null, 2));
  const token = writeToken(privateKey);
  if (tokenOnly) {
    console.log(token);
    return;
  }
  startServer(publicJwkSet);
}

main();

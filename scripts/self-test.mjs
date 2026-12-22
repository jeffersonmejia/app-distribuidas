// SOLID: SRP — ORQUESTA LA AUTO-VERIFICACIÓN COMPLETA DEL SOFTWARE (COMMITLINT, BACKEND, LINT, BUILD, UNIT Y E2E).

import { existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import process from 'node:process'

const args = new Set(process.argv.slice(2))
const skipBackend = args.has('--skip-backend')
const skipE2e = args.has('--skip-e2e')
const hasRootCommitlint = existsSync('node_modules/@commitlint/load')
const isWin = process.platform === 'win32'
const npmCmd = isWin ? 'npm.cmd' : 'npm'
const mvnCmd = isWin ? 'mvn.cmd' : 'mvn'

const stages = [
  {
    name: 'Commitlint config tests',
    cmd: npmCmd,
    args: ['run', 'test:commitlint'],
    enabled: hasRootCommitlint,
  },
  {
    name: 'Backend unit & integration tests (Maven)',
    cmd: mvnCmd,
    args: ['--batch-mode', '-f', 'backend/pom.xml', 'test'],
    enabled: !skipBackend,
  },
  {
    name: 'Frontend lint (oxlint)',
    cmd: npmCmd,
    args: ['--prefix', 'frontend', 'run', 'lint'],
    enabled: true,
  },
  {
    name: 'Frontend typecheck & build (tsc + vite)',
    cmd: npmCmd,
    args: ['--prefix', 'frontend', 'run', 'build'],
    enabled: true,
  },
  {
    name: 'Frontend unit & component tests (Vitest)',
    cmd: npmCmd,
    args: ['--prefix', 'frontend', 'run', 'test'],
    enabled: true,
  },
  {
    name: 'Frontend autonomous E2E suite (Playwright Chromium)',
    cmd: npmCmd,
    args: ['--prefix', 'frontend', 'run', 'test:e2e:self'],
    enabled: !skipE2e,
  },
]

const results = []
let failed = false

for (const stage of stages) {
  if (!stage.enabled) {
    results.push({ name: stage.name, status: 'SKIPPED', ms: 0 })
    continue
  }

  console.log(`\n=== [AUTO-TEST] ${stage.name} ===`)
  const start = Date.now()
  const run = spawnSync(stage.cmd, stage.args, {
    stdio: 'inherit',
    shell: isWin,
  })
  const ms = Date.now() - start
  const ok = run.status === 0

  results.push({ name: stage.name, status: ok ? 'PASS' : 'FAIL', ms })
  if (!ok) {
    failed = true
    break
  }
}

console.log('\n================ RESUMEN AUTO-TEST ================')
for (const r of results) {
  const sec = (r.ms / 1000).toFixed(1)
  console.log(`  [${r.status.padEnd(7)}] ${r.name} (${sec}s)`)
}
console.log('===================================================\n')

process.exit(failed ? 1 : 0)

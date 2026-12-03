// Tests for the project config, bland-ui/stylelint (npm run test:lint). Bundles scripts/stylelint/project.js the way
// the package build does (esbuild, stylelint external) into a folder beside a copy of tokens.json, then lints
// project CSS with it.
import assert from 'node:assert/strict'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import stylelint from 'stylelint'

// Inside node_modules/.cache, so the bundle finds stylelint by climbing to node_modules, as it does in a project.
const cache = fileURLToPath(new URL('../../node_modules/.cache', import.meta.url))
mkdirSync(cache, { recursive: true })
const dir = mkdtempSync(join(cache, 'bland-stylelint-'))
after(() => rmSync(dir, { recursive: true, force: true }))
copyFileSync(new URL('../../tokens/tokens.json', import.meta.url), join(dir, 'tokens.json'))
await build({ entryPoints: [fileURLToPath(new URL('./project.js', import.meta.url))], bundle: true, platform: 'node', format: 'esm', external: ['stylelint'], outfile: join(dir, 'stylelint.js'), logLevel: 'warning' })
// The bundle imports stylelint from the project; here that is this repo's copy.
writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
const configPath = join(dir, 'stylelint.js')
const { default: config } = await import(pathToFileURL(configPath).href)

const lint = async (code, extra = {}) => {
  const { results } = await stylelint.lint({ code, codeFilename: '/project/src/app.css', config: { ...config, ...extra } })
  return results[0].warnings
}

test('tokens pass', async () => {
  const warnings = await lint(`.card { padding: var(--space-lg); color: var(--text-bold); --bland-radius: var(--rad-md); font: var(--type-body-md); letter-spacing: var(--type-body-md-letter-spacing); }
@media (min-width: 768px) { .card { gap: var(--space-xl); } }`)
  assert.deepEqual(warnings, [])
})

test('hardcoded values are errors with project wording, naming the token', async () => {
  const warnings = await lint('.card { padding: 16px; color: #ffffff; }')
  assert.equal(warnings.length, 2)
  for (const w of warnings) {
    assert.equal(w.severity, 'error')
    assert.match(w.text, /\(bland\/use-tokens\)$/)
    assert.doesNotMatch(w.text, /Godwin|CLAUDE\.md|docs\/|src\/components/)
  }
  assert.match(warnings.find((w) => w.text.includes('16px')).text, /var\(--space-lg\)/)
})

test('brand steps outside brand.css point to the roles', async () => {
  const [w] = await lint('.tag { background: var(--brand-100); }')
  assert.match(w.text, /role tokens built on it/)
})

test("the project's brand override is skipped", async () => {
  const brand = `/* Brand override for Bland: generated from #ff5a1f */
:root { --brand-500: #df4500; --neutral-100: #f4f0ef; --font-body: "Söhne", system-ui, sans-serif; }`
  assert.deepEqual(await lint(brand), [])
})

test('fonts set outside brand.css point to brand.css', async () => {
  const [w] = await lint(':root { --font-body: "Söhne", sans-serif; } .x { color: var(--text-bold); }'.replace(':root {', '.theme {'))
  assert.match(w.text, /brand\.css/)
})

test('a project can lower it to warnings', async () => {
  const [w] = await lint('.card { margin: 12px; }', { rules: { 'bland/use-tokens': [true, { severity: 'warning' }] } })
  assert.equal(w.severity, 'warning')
})

test('a disable comment with a reason allows one exception', async () => {
  const warnings = await lint('.widget {\n  /* stylelint-disable-next-line bland/use-tokens -- third-party widget */\n  width: 300px;\n}')
  assert.deepEqual(warnings, [])
})

test('extends works from a config file', async () => {
  const { results } = await stylelint.lint({ code: '.a { gap: 8px; }', codeFilename: '/project/src/a.css', config: { extends: [configPath] } })
  assert.equal(results[0].warnings.length, 1)
  assert.match(results[0].warnings[0].text, /var\(--space-sm\)/)
})

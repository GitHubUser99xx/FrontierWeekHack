import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

import { CASE_IDS, isCaseBundle, loadCaseBundle } from '../src/caseData.js'

const publicCases = JSON.parse(
  await readFile(new URL('../public/cases.json', import.meta.url), 'utf8'),
)

test('accepts the exported case bundle', () => {
  assert.equal(isCaseBundle(publicCases), true)
  assert.deepEqual(
    Object.keys(publicCases.cases).sort(),
    [...CASE_IDS].sort(),
  )
})

test('rejects invalid case values', () => {
  const invalidCases = structuredClone(publicCases)
  invalidCases.cases.critical_missing_evidence.severity = 'unknown'

  assert.equal(isCaseBundle(invalidCases), false)
})

test('reports a missing cases file', async () => {
  await assert.rejects(
    loadCaseBundle('/cases.json', {
      fetcher: async () => ({ ok: false, status: 404 }),
    }),
    /Case data could not be loaded \(404\)/,
  )
})

test('reports an invalid case bundle', async () => {
  const invalidBundle = { ...publicCases, schema_version: 99 }

  await assert.rejects(
    loadCaseBundle('/cases.json', {
      fetcher: async () => ({
        ok: true,
        json: async () => invalidBundle,
      }),
    }),
    /supported replay schema/,
  )
})

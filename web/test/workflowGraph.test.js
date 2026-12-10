import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

import {
  getWorkflowGraph,
  getWorkflowRoute,
  NOT_CAPTURED,
} from '../src/workflowGraph.js'

const caseBundle = JSON.parse(
  await readFile(new URL('../public/cases.json', import.meta.url), 'utf8'),
)

test('highlights the normal route and records diagnosis as skipped', () => {
  const graph = getWorkflowGraph(caseBundle.cases.normal)
  const route = getWorkflowRoute(caseBundle.cases.normal)

  assert.deepEqual(
    route.map(({ id }) => id),
    ['synthetic-case', 'anomaly-detection', 'routing', 'diagnosis-skipped'],
  )
  assert.equal(graph.branch, 'normal')
  assert.equal(graph.nodes.find(({ id }) => id === 'diagnosis-skipped').status, 'Skipped')
  assert.equal(graph.nodes.find(({ id }) => id === 'fault-diagnosis').active, false)
  assert.equal(graph.edges.find(({ id }) => id === 'routing-to-normal').active, true)
  assert.equal(graph.edges.find(({ id }) => id === 'routing-to-critical').active, false)
})

test('highlights the critical route without inventing report data', () => {
  const graph = getWorkflowGraph(caseBundle.cases.critical_missing_evidence)
  const route = getWorkflowRoute(caseBundle.cases.critical_missing_evidence)

  assert.equal(graph.branch, 'critical')
  assert.deepEqual(
    route.map(({ id }) => id),
    [
      'synthetic-case',
      'anomaly-detection',
      'routing',
      'fault-diagnosis',
      'evidence-check',
      'draft-report',
      'engineer-review',
    ],
  )
  assert.equal(graph.nodes.find(({ id }) => id === 'diagnosis-skipped').active, false)
  assert.equal(graph.nodes.find(({ id }) => id === 'fault-diagnosis').status, 'cause unconfirmed')
  assert.equal(graph.nodes.find(({ id }) => id === 'evidence-check').status, 'No supporting evidence')
  assert.equal(graph.nodes.find(({ id }) => id === 'draft-report').status, NOT_CAPTURED)
  assert.equal(graph.nodes.find(({ id }) => id === 'engineer-review').status, 'pending engineer review')
  assert.equal(graph.edges.find(({ id }) => id === 'routing-to-critical').active, true)
  assert.equal(graph.edges.find(({ id }) => id === 'routing-to-normal').active, false)
})

import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

import {
  getCaseNetwork,
  getNetworkBounds,
  NETWORK_LAYOUT,
} from '../src/caseNetwork.js'
import {
  getWorkflowGraph,
  getWorkflowLayoutBounds,
  WORKFLOW_LAYOUT,
} from '../src/workflowGraph.js'

const caseBundle = JSON.parse(
  await readFile(new URL('../public/cases.json', import.meta.url), 'utf8'),
)

function assertNoNodeOverlap(nodes) {
  for (let first = 0; first < nodes.length; first += 1) {
    for (let second = first + 1; second < nodes.length; second += 1) {
      const a = nodes[first]
      const b = nodes[second]
      const overlaps =
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y

      assert.equal(overlaps, false, `${a.id} overlaps ${b.id}`)
    }
  }
}

test('network node bounds are separate and centered around the selected case', () => {
  const graph = getCaseNetwork(caseBundle.cases.critical_missing_evidence)
  const bounds = getNetworkBounds(graph.nodes)
  const selectedCase = graph.nodes.find(({ id }) => id === 'selected-case')

  assertNoNodeOverlap(graph.nodes)
  assert.equal(
    selectedCase.x + selectedCase.width / 2,
    NETWORK_LAYOUT.width / 2,
  )
  assert.equal(
    selectedCase.y + selectedCase.height / 2,
    NETWORK_LAYOUT.height / 2,
  )
  assert.equal((bounds.minX + bounds.maxX) / 2, NETWORK_LAYOUT.width / 2)
  assert.equal((bounds.minY + bounds.maxY) / 2, NETWORK_LAYOUT.height / 2)
})

test('network relations change with the fixture fields', () => {
  const normal = getCaseNetwork(caseBundle.cases.normal)
  const critical = getCaseNetwork(caseBundle.cases.critical_missing_evidence)

  assert.equal(
    normal.nodes.find(({ id }) => id === 'diagnosis').title,
    'Diagnosis skipped',
  )
  assert.equal(
    critical.nodes.find(({ id }) => id === 'diagnosis').title,
    'Fault Diagnosis Agent',
  )
  assert.equal(
    normal.edges.find(({ id }) => id === 'classification-diagnosis').label,
    'diagnosis skipped',
  )
  assert.equal(
    critical.edges.find(({ id }) => id === 'classification-diagnosis').label,
    'diagnosis called',
  )
  assert.equal(
    critical.edges.find(({ id }) => id === 'evidence-review').label,
    'awaits review',
  )
})

test('workflow replay node bounds remain separate and centered', () => {
  const graph = getWorkflowGraph(
    caseBundle.cases.critical_missing_evidence,
  )
  const bounds = getWorkflowLayoutBounds(graph.nodes)

  assertNoNodeOverlap(graph.nodes)
  assert.ok(
    Math.abs((bounds.minX + bounds.maxX) / 2 - WORKFLOW_LAYOUT.width / 2) < 10,
  )
  assert.ok(
    Math.abs((bounds.minY + bounds.maxY) / 2 - WORKFLOW_LAYOUT.height / 2) < 10,
  )
})

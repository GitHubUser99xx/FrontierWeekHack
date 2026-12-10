export const NOT_CAPTURED = 'Not captured in this replay.'

export const NETWORK_LAYOUT = {
  width: 1080,
  height: 600,
  nodeWidth: 220,
  nodeHeight: 108,
  nodes: {
    selectedCase: { x: 430, y: 246 },
    classification: { x: 90, y: 96 },
    anomalyAgent: { x: 90, y: 396 },
    diagnosis: { x: 430, y: 96 },
    evidence: { x: 770, y: 396 },
    review: { x: 770, y: 96 },
  },
}

const NODE_DEFINITIONS = [
  {
    id: 'selected-case',
    key: 'selectedCase',
    title: 'Selected case',
    category: 'case',
    inputFields: ['case_id'],
    outputFields: ['severity', 'diagnosis_called', 'review_status'],
    description: 'Synthetic fixture selected for this review.',
    status: (fixture) => fixture.case_id,
  },
  {
    id: 'classification',
    key: 'classification',
    title: 'Classification',
    category: 'fact',
    inputFields: ['severity'],
    outputFields: ['severity'],
    description: 'Classification recorded in the fixture.',
    status: (fixture) => `Classified as ${fixture.severity}.`,
  },
  {
    id: 'anomaly-agent',
    key: 'anomalyAgent',
    title: 'Anomaly Detection Agent',
    category: 'agent',
    inputFields: ['case_id'],
    outputFields: ['severity'],
    description: 'Conceptual agent role; no agent execution log is recorded.',
    status: () => 'Conceptual role',
  },
  {
    id: 'diagnosis',
    key: 'diagnosis',
    title: (fixture) =>
      fixture.diagnosis_called ? 'Fault Diagnosis Agent' : 'Diagnosis skipped',
    category: 'agent',
    inputFields: ['diagnosis_called'],
    outputFields: ['diagnosis'],
    description: (fixture) =>
      fixture.diagnosis_called
        ? 'The fixture records a diagnosis call; no tool log is supplied.'
        : 'Diagnosis is skipped in this normal fixture.',
    status: (fixture) =>
      fixture.diagnosis_called
        ? fixture.diagnosis || NOT_CAPTURED
        : 'Skipped',
  },
  {
    id: 'evidence',
    key: 'evidence',
    title: 'Evidence status',
    category: 'fact',
    inputFields: ['trace_events'],
    outputFields: [],
    description: 'Evidence status is derived only from recorded trace events.',
    status: (fixture) =>
      fixture.trace_events.find((event) =>
        event.toLowerCase().includes('evidence'),
      ) || NOT_CAPTURED,
  },
  {
    id: 'review',
    key: 'review',
    title: 'Engineer review',
    category: 'review',
    inputFields: ['review_status'],
    outputFields: ['review_status'],
    description: 'Review state recorded in the fixture; no reviewer action is captured.',
    status: (fixture) => fixture.review_status,
  },
]

function getEdgeDefinitions(fixture) {
  const evidenceEvent = fixture.trace_events.find((event) =>
    event.toLowerCase().includes('evidence'),
  )

  return [
    {
      id: 'case-classification',
      from: 'selected-case',
      to: 'classification',
      label: `severity: ${fixture.severity}`,
      relation: 'fixture field',
      path: 'M430 270 C390 236 352 194 310 160',
      labelPosition: { x: 370, y: 225 },
    },
    {
      id: 'agent-classification',
      from: 'anomaly-agent',
      to: 'classification',
      label: 'conceptual role',
      relation: 'conceptual relation',
      path: 'M200 396 C200 332 200 270 200 204',
      labelPosition: { x: 200, y: 300 },
    },
    {
      id: 'classification-diagnosis',
      from: 'classification',
      to: 'diagnosis',
      label: fixture.diagnosis_called
        ? 'diagnosis called'
        : 'diagnosis skipped',
      relation: 'fixture field: diagnosis_called',
      path: 'M310 150 H430',
      labelPosition: { x: 370, y: 70 },
    },
    {
      id: 'diagnosis-evidence',
      from: 'diagnosis',
      to: 'evidence',
      label: evidenceEvent
        ? `trace: ${evidenceEvent}`
        : 'evidence status not captured',
      relation: evidenceEvent
        ? 'recorded trace event'
        : 'conceptual relation',
      path: 'M650 155 C704 194 722 330 770 424',
      labelPosition: { x: 720, y: 225 },
    },
    {
      id: 'evidence-review',
      from: 'evidence',
      to: 'review',
      label:
        fixture.review_status === 'pending engineer review'
          ? 'awaits review'
          : 'review not required',
      relation: 'fixture field: review_status',
      path: 'M880 396 C880 332 880 270 880 204',
      labelPosition: { x: 880, y: 300 },
    },
  ]
}

export function getCaseNetwork(fixture) {
  const nodes = NODE_DEFINITIONS.map((definition) => {
    const position = NETWORK_LAYOUT.nodes[definition.key]

    return {
      ...definition,
      ...position,
      width: NETWORK_LAYOUT.nodeWidth,
      height: NETWORK_LAYOUT.nodeHeight,
      title:
        typeof definition.title === 'function'
          ? definition.title(fixture)
          : definition.title,
      description:
        typeof definition.description === 'function'
          ? definition.description(fixture)
          : definition.description,
      status: definition.status(fixture),
    }
  })

  return {
    branch:
      fixture.severity === 'normal' && fixture.diagnosis_called === false
        ? 'normal'
        : fixture.severity === 'critical' && fixture.diagnosis_called === true
          ? 'critical'
          : 'unknown',
    nodes,
    edges: getEdgeDefinitions(fixture),
  }
}

export function getNetworkBounds(nodes) {
  return nodes.reduce(
    (bounds, node) => ({
      minX: Math.min(bounds.minX, node.x),
      minY: Math.min(bounds.minY, node.y),
      maxX: Math.max(bounds.maxX, node.x + node.width),
      maxY: Math.max(bounds.maxY, node.y + node.height),
    }),
    {
      minX: Infinity,
      minY: Infinity,
      maxX: -Infinity,
      maxY: -Infinity,
    },
  )
}

export const NOT_CAPTURED = 'Not captured in this replay.'

export const WORKFLOW_LAYOUT = {
  width: 1430,
  height: 350,
  nodeWidth: 176,
  nodeHeight: 92,
}

const NODE_DEFINITIONS = [
  {
    id: 'synthetic-case',
    label: 'Synthetic case',
    x: 24,
    y: 132,
    inputFields: [],
    outputFields: ['case_id'],
    next: 'Anomaly Detection',
    notCaptured: 'No separate execution record for this conceptual stage.',
    status: (fixture) => fixture.case_id || NOT_CAPTURED,
    lane: 'shared',
  },
  {
    id: 'anomaly-detection',
    label: 'Anomaly Detection',
    x: 230,
    y: 132,
    inputFields: ['case_id'],
    outputFields: ['severity'],
    next: 'Routing',
    notCaptured: 'Sensor reading, unit, and threshold decision.',
    status: (fixture) => fixture.severity || NOT_CAPTURED,
    lane: 'shared',
  },
  {
    id: 'routing',
    label: 'Routing',
    x: 436,
    y: 132,
    inputFields: ['severity', 'diagnosis_called', 'review_status'],
    outputFields: [],
    next: (branch) =>
      branch === 'normal'
        ? 'Diagnosis skipped'
        : branch === 'critical'
          ? 'Fault Diagnosis'
          : NOT_CAPTURED,
    notCaptured: 'No separate routing event is captured.',
    status: (fixture, branch) =>
      branch === 'normal'
        ? 'Normal route'
        : branch === 'critical'
          ? 'Critical route'
          : NOT_CAPTURED,
    lane: 'shared',
  },
  {
    id: 'diagnosis-skipped',
    label: 'Diagnosis skipped',
    x: 770,
    y: 35,
    inputFields: ['severity'],
    outputFields: ['diagnosis_called', 'diagnosis'],
    next: 'No diagnosis stage is represented for this normal fixture.',
    notCaptured: (branch) =>
      branch === 'normal'
        ? 'No diagnosis call is recorded for this normal fixture.'
        : 'No separate event for this inactive conceptual stage.',
    status: (fixture, branch) =>
      branch === 'normal'
        ? 'Skipped'
        : 'Not selected by this fixture.',
    lane: 'normal',
  },
  {
    id: 'fault-diagnosis',
    label: 'Fault Diagnosis',
    x: 650,
    y: 235,
    inputFields: ['severity'],
    outputFields: ['diagnosis_called', 'diagnosis'],
    next: 'Evidence check',
    notCaptured: 'No diagnostic log or additional cause evidence.',
    status: (fixture, branch) =>
      branch === 'critical'
        ? fixture.diagnosis || NOT_CAPTURED
        : 'Not selected by this fixture.',
    lane: 'critical',
  },
  {
    id: 'evidence-check',
    label: 'Evidence check',
    x: 845,
    y: 235,
    inputFields: ['trace_events'],
    outputFields: [],
    next: 'Draft report',
    notCaptured: 'No reading, unit, threshold decision, or cited evidence.',
    status: (fixture, branch) =>
      branch === 'critical'
        ? fixture.trace_events.find((event) =>
            event.toLowerCase().includes('evidence'),
          ) || NOT_CAPTURED
        : 'Not selected by this fixture.',
    lane: 'critical',
  },
  {
    id: 'draft-report',
    label: 'Draft report',
    x: 1040,
    y: 235,
    inputFields: ['diagnosis', 'trace_events'],
    outputFields: [],
    next: 'Engineer review',
    notCaptured: 'No draft report content is captured.',
    status: (fixture, branch) =>
      branch === 'critical'
        ? NOT_CAPTURED
        : 'Not selected by this fixture.',
    lane: 'critical',
  },
  {
    id: 'engineer-review',
    label: 'Engineer review',
    x: 1235,
    y: 235,
    inputFields: ['review_status'],
    outputFields: [],
    next: 'No later step is represented in this conceptual graph.',
    notCaptured: 'No reviewer action or outcome is captured.',
    status: (fixture, branch) =>
      branch === 'critical'
        ? fixture.review_status || NOT_CAPTURED
        : 'Not selected by this fixture.',
    lane: 'critical',
  },
]

const EDGE_DEFINITIONS = [
  {
    id: 'case-to-anomaly',
    from: 'synthetic-case',
    to: 'anomaly-detection',
    path: 'M200 178 H230',
    branch: 'shared',
  },
  {
    id: 'anomaly-to-routing',
    from: 'anomaly-detection',
    to: 'routing',
    path: 'M406 178 H436',
    branch: 'shared',
  },
  {
    id: 'routing-to-normal',
    from: 'routing',
    to: 'diagnosis-skipped',
    path: 'M612 178 C680 178 705 81 770 81',
    branch: 'normal',
  },
  {
    id: 'routing-to-critical',
    from: 'routing',
    to: 'fault-diagnosis',
    path: 'M612 178 C633 178 630 281 650 281',
    branch: 'critical',
  },
  {
    id: 'fault-to-evidence',
    from: 'fault-diagnosis',
    to: 'evidence-check',
    path: 'M826 281 H845',
    branch: 'critical',
  },
  {
    id: 'evidence-to-report',
    from: 'evidence-check',
    to: 'draft-report',
    path: 'M1021 281 H1040',
    branch: 'critical',
  },
  {
    id: 'report-to-review',
    from: 'draft-report',
    to: 'engineer-review',
    path: 'M1216 281 H1235',
    branch: 'critical',
  },
]

function getBranch(fixture) {
  if (
    fixture.severity === 'normal' &&
    fixture.diagnosis_called === false &&
    fixture.review_status === 'not required'
  ) {
    return 'normal'
  }

  if (
    fixture.severity === 'critical' &&
    fixture.diagnosis_called === true &&
    fixture.review_status === 'pending engineer review'
  ) {
    return 'critical'
  }

  return null
}

export function getWorkflowGraph(fixture) {
  const branch = getBranch(fixture)
  const activeStepIds = [
    'synthetic-case',
    'anomaly-detection',
    'routing',
    ...(branch === 'normal'
      ? ['diagnosis-skipped']
      : branch === 'critical'
        ? [
            'fault-diagnosis',
            'evidence-check',
            'draft-report',
            'engineer-review',
          ]
        : []),
  ]

  const nodes = NODE_DEFINITIONS.map((node) => ({
    ...node,
    width: WORKFLOW_LAYOUT.nodeWidth,
    height: WORKFLOW_LAYOUT.nodeHeight,
    active: activeStepIds.includes(node.id),
    status: node.status(fixture, branch),
    next: typeof node.next === 'function' ? node.next(branch) : node.next,
    notCaptured:
      typeof node.notCaptured === 'function'
        ? node.notCaptured(branch)
        : node.notCaptured,
  }))

  return {
    branch,
    label:
      branch === 'normal'
        ? 'Normal route'
        : branch === 'critical'
          ? 'Critical route'
          : 'Route unavailable',
    activeStepIds,
    nodes,
    edges: EDGE_DEFINITIONS.map((edge) => ({
      ...edge,
      active:
        edge.branch === 'shared' ||
        (branch !== null && edge.branch === branch),
    })),
  }
}

export function getWorkflowLayoutBounds(nodes) {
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

export function getWorkflowRoute(fixture) {
  const graph = getWorkflowGraph(fixture)
  const activeIds = new Set(graph.activeStepIds)
  return graph.nodes.filter((node) => activeIds.has(node.id))
}

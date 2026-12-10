export const SENSOR_DEMO_DATA = {
  dataKind: 'synthetic_demo',
  unit: 'bar',
  xAxis: 'sample_order',
  sampleNumberStart: 1,
  thresholdRule: {
    operator: '>=',
    value: 10.0,
    classificationOnMatch: 'critical',
  },
  cases: {
    normal: {
      machineId: 'DEMO-AIRCRAFT-01',
      sensorId: 'DEMO-PRESSURE-01',
      samples: [9.2, 9.4, 9.6, 9.8, 9.7, 9.5],
      expectedFirstCriticalSample: null,
    },
    critical_missing_evidence: {
      machineId: 'DEMO-AIRCRAFT-02',
      sensorId: 'DEMO-PRESSURE-01',
      samples: [9.1, 9.4, 9.8, 10.0, 10.3, 10.5],
      expectedFirstCriticalSample: 4,
    },
  },
}

export function getFirstThresholdCrossing(samples, thresholdRule) {
  const index = samples.findIndex((sample) => {
    if (thresholdRule.operator === '>=') return sample >= thresholdRule.value
    if (thresholdRule.operator === '>') return sample > thresholdRule.value
    return false
  })

  return index < 0 ? null : index
}

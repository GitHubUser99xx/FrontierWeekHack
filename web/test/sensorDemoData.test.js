import assert from 'node:assert/strict'
import test from 'node:test'

import {
  getFirstThresholdCrossing,
  SENSOR_DEMO_DATA,
} from '../src/sensorDemoData.js'

test('critical synthetic pressure first crosses the threshold at sample 4', () => {
  const series = SENSOR_DEMO_DATA.cases.critical_missing_evidence
  const index = getFirstThresholdCrossing(
    series.samples,
    SENSOR_DEMO_DATA.thresholdRule,
  )

  assert.equal(index + SENSOR_DEMO_DATA.sampleNumberStart, 4)
  assert.equal(series.samples[index], SENSOR_DEMO_DATA.thresholdRule.value)
  assert.equal(series.expectedFirstCriticalSample, 4)
})

test('normal synthetic pressure has no threshold crossing', () => {
  const series = SENSOR_DEMO_DATA.cases.normal

  assert.equal(
    getFirstThresholdCrossing(
      series.samples,
      SENSOR_DEMO_DATA.thresholdRule,
    ),
    null,
  )
  assert.equal(series.expectedFirstCriticalSample, null)
})

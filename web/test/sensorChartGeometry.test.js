import assert from 'node:assert/strict'
import test from 'node:test'

import {
  createSensorChartTransform,
  SENSOR_CHART,
} from '../src/sensorChartGeometry.js'
import {
  getFirstThresholdCrossing,
  SENSOR_DEMO_DATA,
} from '../src/sensorDemoData.js'

test('critical sample 4 and the synthetic threshold share one chart coordinate', () => {
  const transform = createSensorChartTransform()
  const series = SENSOR_DEMO_DATA.cases.critical_missing_evidence
  const crossingIndex = getFirstThresholdCrossing(
    series.samples,
    SENSOR_DEMO_DATA.thresholdRule,
  )
  const crossingPoint = transform.pointForSample(
    series.samples[crossingIndex],
    crossingIndex,
    series.samples.length,
  )

  assert.equal(crossingIndex + SENSOR_DEMO_DATA.sampleNumberStart, 4)
  assert.equal(
    crossingPoint.y,
    transform.yForValue(SENSOR_DEMO_DATA.thresholdRule.value),
  )
})

test('pointer coordinates map back to the same chart point at desktop and mobile sizes', () => {
  const transform = createSensorChartTransform()
  const chartPoint = transform.pointForSample(10, 3, 6)

  for (const bounds of [
    { left: 100, top: 50, width: 900, height: 300 },
    { left: 10, top: 20, width: 320, height: 300 },
  ]) {
    const pointerPoint = transform.pointFromPointer(
      bounds.left + (chartPoint.x / SENSOR_CHART.width) * bounds.width,
      bounds.top + (chartPoint.y / SENSOR_CHART.height) * bounds.height,
      bounds,
    )

    assert.equal(pointerPoint.x, chartPoint.x)
    assert.equal(pointerPoint.y, chartPoint.y)
  }
})

import { useState } from 'react'
import {
  getFirstThresholdCrossing,
  SENSOR_DEMO_DATA,
} from './sensorDemoData.js'
import {
  createSensorChartTransform,
  SENSOR_CHART,
} from './sensorChartGeometry.js'

const TICKS = [11, 10, 9, 8]
const CHART_TRANSFORM = createSensorChartTransform()

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function getNearestSampleIndex(point, samples) {
  return samples.reduce((nearestIndex, value, index) => {
    const candidate = CHART_TRANSFORM.pointForSample(
      value,
      index,
      samples.length,
    )
    const nearest = CHART_TRANSFORM.pointForSample(
      samples[nearestIndex],
      nearestIndex,
      samples.length,
    )
    const candidateDistance =
      (candidate.x - point.x) ** 2 + (candidate.y - point.y) ** 2
    const nearestDistance =
      (nearest.x - point.x) ** 2 + (nearest.y - point.y) ** 2

    return candidateDistance < nearestDistance ? index : nearestIndex
  }, 0)
}

function SensorAnalysis({
  fixture,
  selectedSampleIndex,
  onSelectSample,
  linkedChapter,
}) {
  const [hoveredSampleIndex, setHoveredSampleIndex] = useState(null)
  const series = SENSOR_DEMO_DATA.cases[fixture.case_id]
  const crossingIndex = getFirstThresholdCrossing(
    series.samples,
    SENSOR_DEMO_DATA.thresholdRule,
  )
  const crossingSample =
    crossingIndex === null
      ? null
      : crossingIndex + SENSOR_DEMO_DATA.sampleNumberStart
  const safeIndex = Math.max(
    0,
    Math.min(selectedSampleIndex, series.samples.length - 1),
  )
  const selectedSample = series.samples[safeIndex]
  const samplePoints = series.samples.map((value, index) =>
    CHART_TRANSFORM.pointForSample(value, index, series.samples.length),
  )
  const linePoints = samplePoints
    .map(({ x, y }) => `${x},${y}`)
    .join(' ')
  const thresholdY = CHART_TRANSFORM.yForValue(
    SENSOR_DEMO_DATA.thresholdRule.value,
  )

  function handlePointerMove(event) {
    const bounds = event.currentTarget.getBoundingClientRect()
    const pointerPoint = CHART_TRANSFORM.pointFromPointer(
      event.clientX,
      event.clientY,
      bounds,
    )
    setHoveredSampleIndex(getNearestSampleIndex(pointerPoint, series.samples))
  }

  return (
    <section
      className="sensor-analysis-panel"
      aria-labelledby="sensor-analysis-heading"
    >
      <header className="sensor-analysis-heading">
        <div>
          <p className="sensor-kicker">01 · Sensor Analysis</p>
          <h2 id="sensor-analysis-heading">Pressure signal</h2>
          <p className="sensor-finding-lead" role="status">
            {crossingIndex === null
              ? 'No sample meets the synthetic threshold'
              : `Sample ${crossingSample} meets the synthetic threshold at ${series.samples[crossingIndex].toFixed(1)} ${SENSOR_DEMO_DATA.unit}`}
          </p>
          <p>Inspect the synthetic pressure samples in their supplied order.</p>
        </div>
        <figure className="sensor-aircraft-figure">
          <img
            alt=""
            aria-hidden="true"
            decoding="async"
            height="128"
            src={`${import.meta.env.BASE_URL}images/sensor-analysis/aircraft-silhouette.svg`}
            width="360"
          />
          <figcaption>Illustrative aircraft silhouette · no component identified</figcaption>
        </figure>
        <div
          className={`sensor-crossing-state${crossingIndex === null ? ' is-normal' : ' is-critical'}`}
          role="status"
        >
          {crossingIndex === null
            ? 'No sample meets the synthetic threshold'
            : `First sample at or above threshold · Sample ${crossingSample}`}
        </div>
      </header>

      <div className="sensor-metadata-strip" aria-label="Synthetic demo metadata">
        <div>
          <span>Data source</span>
          <strong>Synthetic demo</strong>
        </div>
        <div>
          <span>Asset ID</span>
          <strong>{series.machineId}</strong>
        </div>
        <div>
          <span>Sensor ID</span>
          <strong>{series.sensorId}</strong>
        </div>
        <div>
          <span>Synthetic threshold</span>
          <strong>
            {SENSOR_DEMO_DATA.thresholdRule.operator}{' '}
            {SENSOR_DEMO_DATA.thresholdRule.value.toFixed(1)}{' '}
            {SENSOR_DEMO_DATA.unit}
          </strong>
        </div>
      </div>

      {linkedChapter && (
        <div className="sensor-chapter-link" role="status">
          <span>Case Story · {linkedChapter.number} {linkedChapter.title}</span>
          <span>{linkedChapter.chartNote}</span>
        </div>
      )}

      <div className="sensor-analysis-layout">
        <div className="sensor-chart-column">
          <figure className="sensor-chart-figure">
            <figcaption className="sensor-chart-caption">
              <span>
                <strong>Pressure · {SENSOR_DEMO_DATA.unit}</strong>
                <small>
                  No timestamps supplied · horizontal axis is sample order
                </small>
              </span>
              <span className="sensor-chart-legend">
                <span><i className="legend-pressure" /> Synthetic reading</span>
                <span><i className="legend-threshold" /> Synthetic threshold</span>
              </span>
            </figcaption>

            <div className="sensor-chart">
              <div className="sensor-y-axis" aria-hidden="true">
                {TICKS.map((tick) => (
                  <span
                    key={tick}
                    style={{
                      top: `${(CHART_TRANSFORM.yForValue(tick) / SENSOR_CHART.height) * 100}%`,
                    }}
                  >
                    {tick}
                  </span>
                ))}
              </div>
              <div
                className="sensor-plot"
                onPointerLeave={() => setHoveredSampleIndex(null)}
                onPointerMove={handlePointerMove}
              >
                <svg
                  className="sensor-plot-lines"
                  viewBox={`0 0 ${SENSOR_CHART.width} ${SENSOR_CHART.height}`}
                  preserveAspectRatio="none"
                  role="img"
                  aria-label={`Synthetic pressure samples for ${series.machineId}. Values are in ${SENSOR_DEMO_DATA.unit}, in sample order; the synthetic threshold is ${SENSOR_DEMO_DATA.thresholdRule.value.toFixed(1)} ${SENSOR_DEMO_DATA.unit}.`}
                >
                  {TICKS.filter(
                    (tick) => tick !== SENSOR_DEMO_DATA.thresholdRule.value,
                  ).map((tick) => {
                    const y = CHART_TRANSFORM.yForValue(tick)
                    return (
                      <line
                        className="sensor-grid-line"
                        key={tick}
                        x1={SENSOR_CHART.plot.left}
                        x2={SENSOR_CHART.plot.right}
                        y1={y}
                        y2={y}
                      />
                    )
                  })}
                  <line
                    className="sensor-grid-line is-threshold"
                    x1={SENSOR_CHART.plot.left}
                    x2={SENSOR_CHART.plot.right}
                    y1={thresholdY}
                    y2={thresholdY}
                  />
                  {samplePoints.map(({ x }, index) => (
                    <line
                      className="sensor-sample-guide"
                      key={`guide-${index}`}
                      x1={x}
                      x2={x}
                      y1={SENSOR_CHART.plot.top}
                      y2={SENSOR_CHART.plot.bottom}
                    />
                  ))}
                  <path
                    className="sensor-plot-axes"
                    d={`M${SENSOR_CHART.plot.left} ${SENSOR_CHART.plot.top}V${SENSOR_CHART.plot.bottom}H${SENSOR_CHART.plot.right}`}
                  />
                  <polyline
                    className="sensor-series-line"
                    points={linePoints}
                  />
                </svg>

                <div className="sensor-marker-layer">
                  {series.samples.map((value, index) => {
                    const position = samplePoints[index]
                    const isCrossing = crossingIndex === index
                    const isSelected = safeIndex === index
                    const isHovered = hoveredSampleIndex === index
                    const sampleNumber =
                      index + SENSOR_DEMO_DATA.sampleNumberStart

                    return (
                      <button
                        className={`sensor-point${isCrossing ? ' is-crossing' : ''}${isSelected ? ' is-selected' : ''}${isHovered ? ' is-hovered' : ''}`}
                        key={sampleNumber}
                        type="button"
                        aria-pressed={isSelected}
                        aria-label={`Sample ${sampleNumber}: ${value.toFixed(1)} ${SENSOR_DEMO_DATA.unit}${isCrossing ? ', first sample at or above threshold' : ''}`}
                        onFocus={() => setHoveredSampleIndex(index)}
                        onPointerEnter={() => setHoveredSampleIndex(index)}
                        onClick={() => onSelectSample(index)}
                        style={{ left: position.left, top: position.top }}
                      >
                        <span className="sensor-point-dot" />
                        {(isSelected || isCrossing || isHovered) && (
                          <span className="sensor-point-value">
                            {value.toFixed(1)}
                          </span>
                        )}
                        {isCrossing && (
                          <span className="sensor-crossing-tag">
                            FIRST SAMPLE
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
                <span
                  className="sensor-threshold-label"
                  style={{
                    top: `${(thresholdY / SENSOR_CHART.height) * 100}%`,
                  }}
                >
                  Threshold {SENSOR_DEMO_DATA.thresholdRule.operator}{' '}
                  {SENSOR_DEMO_DATA.thresholdRule.value.toFixed(1)}{' '}
                  {SENSOR_DEMO_DATA.unit}
                </span>
              </div>
              <div className="sensor-x-axis" aria-hidden="true">
                {series.samples.map((_, index) => (
                  <span
                    key={index}
                    style={{
                      left: `${(samplePoints[index].x / SENSOR_CHART.width) * 100}%`,
                    }}
                  >
                    {index + SENSOR_DEMO_DATA.sampleNumberStart}
                  </span>
                ))}
              </div>
              <span className="sensor-y-axis-title" aria-hidden="true">
                Pressure ({SENSOR_DEMO_DATA.unit})
              </span>
              <span className="sensor-x-axis-title" aria-hidden="true">
                Sample order
              </span>
            </div>
          </figure>

          <div
            className="sensor-sample-selector"
            aria-label="Inspect pressure samples"
          >
            {series.samples.map((value, index) => {
              const sampleNumber = index + SENSOR_DEMO_DATA.sampleNumberStart
              return (
                <button
                  aria-pressed={safeIndex === index}
                  key={`sample-${sampleNumber}`}
                  onClick={() => onSelectSample(index)}
                  type="button"
                >
                  <span>Sample {String(sampleNumber).padStart(2, '0')}</span>
                  <strong>{value.toFixed(1)} {SENSOR_DEMO_DATA.unit}</strong>
                </button>
              )
            })}
          </div>
        </div>

        <aside className="sensor-side-rail">
          <section className="sensor-finding-card" aria-live="polite">
            <p className="sensor-kicker">Synthetic threshold finding</p>
            <h3>
              {crossingIndex === null
                ? 'No sample meets the synthetic threshold'
                : `Sample ${crossingSample} meets the synthetic threshold at ${series.samples[crossingIndex].toFixed(1)} ${SENSOR_DEMO_DATA.unit}`}
            </h3>
            {crossingIndex !== null && (
              <p>
                First sample at or above threshold: Sample {crossingSample}
              </p>
            )}
          </section>

          <section className="sensor-reading-detail" aria-live="polite">
            <p className="sensor-kicker">Selected synthetic sample</p>
            <h3>
              Sample {String(safeIndex + SENSOR_DEMO_DATA.sampleNumberStart).padStart(2, '0')}
            </h3>
            <p className="sensor-reading-value">
              {selectedSample.toFixed(1)} <span>{SENSOR_DEMO_DATA.unit}</span>
            </p>
            <p>
              {selectedSample >= SENSOR_DEMO_DATA.thresholdRule.value
                ? 'At or above the synthetic threshold.'
                : 'Below the synthetic threshold.'}
            </p>
          </section>

          <section
            className="sensor-fixture-status"
            aria-label="Scripted case fields, separate from the chart"
          >
            <p className="sensor-kicker">Scripted fixture fields · separate from plot</p>
            <dl>
              <div>
                <dt>Severity</dt>
                <dd>{capitalize(fixture.severity)}</dd>
              </div>
              <div>
                <dt>Diagnosis</dt>
                <dd>{capitalize(fixture.diagnosis)}</dd>
              </div>
              <div>
                <dt>Engineer review</dt>
                <dd>{capitalize(fixture.review_status)}</dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>

      <p className="sensor-data-note">
        Synthetic demo readings and threshold are separate from the scripted
        case fields shown beside the chart. No aircraft telemetry is represented.
      </p>
    </section>
  )
}

export default SensorAnalysis

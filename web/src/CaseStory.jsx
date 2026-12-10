import { useState } from 'react'
import { getFirstThresholdCrossing, SENSOR_DEMO_DATA } from './sensorDemoData.js'
import StoryIllustration from './StoryIllustration.jsx'

function CaseStory({ fixture, onJumpToSensor }) {
  const [selectedChapterId, setSelectedChapterId] = useState('observe')
  const series = SENSOR_DEMO_DATA.cases[fixture.case_id]
  const crossingIndex = getFirstThresholdCrossing(
    series.samples,
    SENSOR_DEMO_DATA.thresholdRule,
  )
  const lastSampleIndex = series.samples.length - 1
  const crossingNumber =
    crossingIndex === null
      ? null
      : crossingIndex + SENSOR_DEMO_DATA.sampleNumberStart

  const chapters = [
    {
      id: 'observe',
      number: '01',
      title: 'Observe',
      summary: 'Begin with the supplied synthetic pressure series.',
      detail: (
        <>
          <strong>Sample 01</strong> measures{' '}
          <strong>{series.samples[0].toFixed(1)} {SENSOR_DEMO_DATA.unit}</strong>.
          The horizontal axis is sample order; no timestamps are provided.
        </>
      ),
      chartNote: `Sample 01 · ${series.samples[0].toFixed(1)} ${SENSOR_DEMO_DATA.unit}`,
      sampleIndex: 0,
    },
    {
      id: 'detect',
      number: '02',
      title: 'Detect',
      summary: 'Compare the synthetic readings with the demo threshold.',
      detail:
        crossingNumber === null ? (
          <>
            No sample reaches the demo rule of{' '}
            <strong>
              {SENSOR_DEMO_DATA.thresholdRule.operator}{' '}
              {SENSOR_DEMO_DATA.thresholdRule.value.toFixed(1)}{' '}
              {SENSOR_DEMO_DATA.unit}
            </strong>
            . There is no threshold crossing in this series.
          </>
        ) : (
          <>
            <strong>Sample {String(crossingNumber).padStart(2, '0')}</strong> is
            the first value at or above{' '}
            <strong>
              {SENSOR_DEMO_DATA.thresholdRule.value.toFixed(1)}{' '}
              {SENSOR_DEMO_DATA.unit}
            </strong>
            . This threshold comparison is separate from the case's recorded
            outcome.
          </>
        ),
      chartNote:
        crossingNumber === null
          ? 'No sample reaches the demo threshold'
          : `First crossing · Sample ${String(crossingNumber).padStart(2, '0')}`,
      sampleIndex: crossingIndex ?? lastSampleIndex,
    },
    {
      id: 'investigate',
      number: '03',
      title: 'Investigate',
      summary: 'A threshold result is not an explanation of cause.',
      detail:
        fixture.severity === 'critical' ? (
          <>
            <span className="story-data-label">Fixture diagnosis</span>
            <strong>{fixture.diagnosis}</strong>
            <span className="story-data-label">Recorded event</span>
            <q>{fixture.trace_events.find((event) => event === 'No supporting evidence') ?? 'Not captured in this replay.'}</q>
          </>
        ) : (
          <>
            <span className="story-data-label">Fixture diagnosis</span>
            <strong>{fixture.diagnosis}</strong>
            <span className="story-data-label">Recorded event</span>
            <q>{fixture.trace_events.find((event) => event === 'Diagnosis skipped') ?? 'Not captured in this replay.'}</q>
          </>
        ),
      chartNote:
        fixture.severity === 'critical'
          ? 'A crossing does not confirm a cause'
          : 'Diagnosis skipped in the normal fixture',
      sampleIndex: crossingIndex ?? lastSampleIndex,
    },
    {
      id: 'handoff',
      number: '04',
      title: 'Hand off',
      summary: 'Read the case state without implying a completed review.',
      detail:
        fixture.severity === 'critical' ? (
          <>
            <span className="story-data-label">Fixture review status</span>
            <strong>{fixture.review_status}</strong>
            <span className="story-data-label">Reviewer guidance · not a completed check</span>
            <span>Verify readings and units, the threshold decision, and supporting evidence.</span>
          </>
        ) : (
          <>
            <span className="story-data-label">Fixture review status</span>
            <strong>{fixture.review_status}</strong>
            <span>Diagnosis is skipped and engineer review is not required in this normal fixture.</span>
          </>
        ),
      chartNote:
        fixture.severity === 'critical'
          ? 'Pending review · cause remains unconfirmed'
          : 'Review not required in the normal fixture',
      sampleIndex: crossingIndex ?? lastSampleIndex,
    },
  ]

  return (
    <section className="case-story" aria-labelledby="case-story-heading">
      <header className="case-story-heading">
        <div>
          <p className="sensor-kicker">Illustrated case story</p>
          <h2 id="case-story-heading">From signal to handoff</h2>
          <p>Four short chapters connect the demo signal to the scripted case state.</p>
        </div>
        <span className="story-illustration-note">Original illustrations · illustrative only</span>
      </header>

      <div className="case-story-layout">
        <ol className="story-chapter-list">
          {chapters.map((chapter) => (
            <li key={chapter.id}>
              <article
                className={`story-chapter story-chapter--${chapter.id}${selectedChapterId === chapter.id ? ' is-selected' : ''}`}
              >
                <div className="story-chapter-art">
                  <StoryIllustration chapter={chapter.id} />
                </div>
                <div className="story-chapter-copy">
                  <button
                    aria-controls={`story-detail-${chapter.id}`}
                    aria-expanded={selectedChapterId === chapter.id}
                    className="story-chapter-select"
                    onClick={() =>
                      setSelectedChapterId((current) =>
                        current === chapter.id ? '' : chapter.id,
                      )
                    }
                    type="button"
                  >
                    <span className="story-chapter-number">{chapter.number}</span>
                    <span className="story-chapter-title">
                      <strong>{chapter.title}</strong>
                      <span>{chapter.summary}</span>
                    </span>
                    <span className="story-chapter-chevron" aria-hidden="true">
                      {selectedChapterId === chapter.id ? '−' : '+'}
                    </span>
                  </button>
                  <div
                    className="story-chapter-detail"
                    hidden={selectedChapterId !== chapter.id}
                    id={`story-detail-${chapter.id}`}
                  >
                    {chapter.detail}
                    <button
                      className="story-chart-link"
                      onClick={() =>
                        onJumpToSensor(chapter.sampleIndex, {
                          number: chapter.number,
                          title: chapter.title,
                          chartNote: chapter.chartNote,
                        })
                      }
                      type="button"
                    >
                      {chapter.id === 'detect'
                        ? crossingNumber === null
                          ? 'View the last sample on chart'
                          : `View crossing at sample ${String(crossingNumber).padStart(2, '0')}`
                        : 'Open related sample in Sensor Analysis'}
                      <span aria-hidden="true">→</span>
                    </button>
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export default CaseStory

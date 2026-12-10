import { useEffect, useState } from 'react'
import './App.css'

const CASES = [
  {
    id: 'critical_missing_evidence',
    name: 'Critical · Missing evidence',
    shortName: 'Missing evidence',
    index: '01',
  },
  {
    id: 'normal',
    name: 'Normal operations',
    shortName: 'Normal operations',
    index: '02',
  },
]

const EXPECTED_RESULTS = {
  critical_missing_evidence: {
    severity: 'critical',
    diagnosis_called: true,
    review_status: 'pending engineer review',
  },
  normal: {
    severity: 'normal',
    diagnosis_called: false,
    review_status: 'not required',
  },
}

const RESULT_ROWS = [
  { key: 'severity', label: 'Severity' },
  { key: 'diagnosis_called', label: 'Diagnosis' },
  { key: 'review_status', label: 'Engineer review' },
]

function isCaseBundle(value) {
  if (
    !value ||
    value.schema_version !== 1 ||
    value.mode !== 'scripted replay' ||
    !value.cases
  ) {
    return false
  }

  return CASES.every(({ id }) => {
    const item = value.cases[id]
    return (
      item &&
      typeof item.severity === 'string' &&
      typeof item.diagnosis_called === 'boolean' &&
      typeof item.diagnosis === 'string' &&
      typeof item.review_status === 'string' &&
      Array.isArray(item.trace_events) &&
      item.trace_events.every((event) => typeof event === 'string')
    )
  })
}

function formatResult(key, value) {
  if (key === 'diagnosis_called') {
    return value ? 'Executed' : 'Skipped'
  }

  if (key === 'severity') {
    return value.charAt(0).toUpperCase() + value.slice(1)
  }

  return value.charAt(0).toUpperCase() + value.slice(1)
}

function App() {
  const [caseBundle, setCaseBundle] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [selectedCaseId, setSelectedCaseId] = useState(
    'critical_missing_evidence',
  )

  useEffect(() => {
    const controller = new AbortController()

    async function loadCases() {
      try {
        const response = await fetch(
          `${import.meta.env.BASE_URL}cases.json`,
          { signal: controller.signal },
        )
        if (!response.ok) {
          throw new Error(`Case data could not be loaded (${response.status}).`)
        }

        const payload = await response.json()
        if (!isCaseBundle(payload)) {
          throw new Error('Case data does not match the supported replay schema.')
        }

        setCaseBundle(payload)
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(
            error instanceof Error
              ? error.message
              : 'Case data could not be loaded.',
          )
        }
      }
    }

    loadCases()
    return () => controller.abort()
  }, [])

  if (loadError) {
    return (
      <div className="app-shell">
        <Header />
        <p className="replay-banner">
          <span className="banner-mark" aria-hidden="true">!</span>
          Scripted replay <span aria-hidden="true">•</span> Synthetic data
          <span aria-hidden="true">•</span> Not for aircraft maintenance
        </p>
        <main id="main-content" className="load-state" role="alert">
          <p className="eyebrow">CASE DATA UNAVAILABLE</p>
          <h1>Dashboard could not load</h1>
          <p>{loadError}</p>
          <p className="load-hint">
            Check that <code>web/public/cases.json</code> exists and matches the
            scripted replay schema.
          </p>
        </main>
      </div>
    )
  }

  if (!caseBundle) {
    return (
      <div className="app-shell">
        <Header />
        <p className="replay-banner">
          <span className="banner-mark" aria-hidden="true">!</span>
          Scripted replay <span aria-hidden="true">•</span> Synthetic data
          <span aria-hidden="true">•</span> Not for aircraft maintenance
        </p>
        <main id="main-content" className="load-state" role="status">
          <p className="eyebrow">LOCAL CASE FILE</p>
          <h1>Loading replay data</h1>
          <p>Reading the static case bundle.</p>
        </main>
      </div>
    )
  }

  const selectedCase = caseBundle.cases[selectedCaseId]
  const expected = EXPECTED_RESULTS[selectedCaseId]
  const evidenceEvent = selectedCase.trace_events.find((event) =>
    event.toLowerCase().includes('evidence'),
  )
  const diagnosisTitle = selectedCase.diagnosis_called
    ? formatResult('diagnosis', selectedCase.diagnosis)
    : 'Diagnosis not required'

  return (
    <div className="app-shell">
      <Header />
      <p className="replay-banner">
        <span className="banner-mark" aria-hidden="true">!</span>
        Scripted replay <span aria-hidden="true">•</span> Synthetic data
        <span aria-hidden="true">•</span> Not for aircraft maintenance
      </p>

      <div className="dashboard-layout">
        <aside className="case-rail" aria-label="Case navigation">
          <div className="rail-heading">
            <p className="eyebrow">REPLAY FILES</p>
            <span className="case-count">02</span>
          </div>
          <p className="rail-caption">Select a scripted case</p>
          <nav className="case-list" aria-label="Select a case">
            {CASES.map((item) => {
              const caseData = caseBundle.cases[item.id]
              const isSelected = selectedCaseId === item.id

              return (
                <button
                  className={`case-card${isSelected ? ' is-selected' : ''}`}
                  type="button"
                  key={item.id}
                  aria-pressed={isSelected}
                  aria-label={`${item.name}, ${caseData.severity} severity, ${caseData.review_status}`}
                  onClick={() => setSelectedCaseId(item.id)}
                >
                  <span className="case-card-top">
                    <span className="case-index">CASE {item.index}</span>
                    <span
                      className={`case-severity case-severity--${caseData.severity}`}
                    >
                      {caseData.severity}
                    </span>
                  </span>
                  <span className="case-card-name">{item.shortName}</span>
                  <span className="case-card-status">{caseData.review_status}</span>
                </button>
              )
            })}
          </nav>
          <div className="rail-footnote">
            <span className="rail-footnote-mark" aria-hidden="true">↳</span>
            Local fixture only
          </div>
        </aside>

        <main id="main-content" className="case-workspace">
          <div className="workspace-heading">
            <div>
              <p className="eyebrow">FLIGHT SYSTEMS / PREDICTIVE TRIAGE</p>
              <p className="case-reference">
                CASE ID <span>{selectedCase.case_id}</span>
              </p>
            </div>
            <span className="schema-label">
              SCHEMA {String(caseBundle.schema_version).padStart(2, '0')}
            </span>
          </div>

          <div className="workspace-grid">
            <div className="primary-column">
              <section
                className="decision-panel"
                aria-labelledby="decision-heading"
                data-severity={selectedCase.severity}
              >
                <div className="decision-meta">
                  <span className="decision-label">
                    <span className="status-dot" aria-hidden="true" />
                    DECISION SUMMARY
                  </span>
                  <span
                    className={`review-status${selectedCase.review_status === 'pending engineer review' ? ' review-status--pending' : ''}`}
                  >
                    {formatResult('review_status', selectedCase.review_status)}
                  </span>
                </div>

                <h1 id="decision-heading" className="severity-headline">
                  {selectedCase.severity}
                </h1>
                <h2 className="diagnosis-heading">{diagnosisTitle}</h2>
                <p className="decision-copy">
                  {selectedCase.diagnosis_called
                    ? 'A diagnostic result is recorded in this replay. Engineer review remains pending.'
                    : 'This normal case records no diagnosis call and requires no engineer review.'}
                </p>

                <div className="evidence-status">
                  <span className="evidence-label">EVIDENCE STATUS</span>
                  <span
                    className={`evidence-value${evidenceEvent ? ' evidence-value--noted' : ''}`}
                  >
                    {evidenceEvent || 'No evidence statement in this case trace'}
                  </span>
                </div>
              </section>

              <section
                className="results-panel"
                aria-labelledby="results-heading"
              >
                <div className="section-heading">
                  <div>
                    <p className="eyebrow">BEHAVIOR CHECK</p>
                    <h2 id="results-heading">Expected vs actual</h2>
                  </div>
                  <span className="section-index">01 / 02</span>
                </div>

                <div className="results-table-wrap">
                  <table className="results-table">
                    <thead>
                      <tr>
                        <th scope="col">CHECK</th>
                        <th scope="col">EXPECTED</th>
                        <th scope="col">ACTUAL</th>
                        <th scope="col"><span className="sr-only">Result</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {RESULT_ROWS.map(({ key, label }) => {
                        const actualValue = selectedCase[key]
                        const matches = actualValue === expected[key]
                        return (
                          <tr key={key}>
                            <th scope="row">{label}</th>
                            <td>{formatResult(key, expected[key])}</td>
                            <td>{formatResult(key, actualValue)}</td>
                            <td>
                              <span
                                className={`result-mark${matches ? '' : ' result-mark--mismatch'}`}
                                aria-label={
                                  matches
                                    ? 'Matches expected behavior'
                                    : 'Does not match expected behavior'
                                }
                              >
                                {matches ? 'MATCH' : 'CHECK'}
                              </span>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                <p className="results-note">
                  Compared directly with the selected case output.
                </p>
              </section>

              <details className="raw-data">
                <summary>
                  <span>
                    <span className="eyebrow">SOURCE OUTPUT</span>
                    <span className="raw-title">View raw case JSON</span>
                  </span>
                  <span className="raw-toggle" aria-hidden="true">+</span>
                </summary>
                <pre>
                  <code>{JSON.stringify(selectedCase, null, 2)}</code>
                </pre>
              </details>
            </div>

            <aside className="timeline-panel" aria-labelledby="timeline-heading">
              <div className="section-heading timeline-heading">
                <div>
                  <p className="eyebrow">RECORDED SEQUENCE</p>
                  <h2 id="timeline-heading">Event trace</h2>
                </div>
                <span className="section-index">
                  {String(selectedCase.trace_events.length).padStart(2, '0')}
                </span>
              </div>
              <p className="timeline-intro">
                Source events in recorded order. No timestamps supplied.
              </p>
              {selectedCase.trace_events.length > 0 ? (
                <ol className="event-list">
                  {selectedCase.trace_events.map((event, index) => (
                    <li className="event-item" key={`${event}-${index}`}>
                      <span className="event-marker" aria-hidden="true" />
                      <span className="event-number">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <p>{event}</p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="empty-trace">No trace events recorded.</p>
              )}
              <div className="timeline-foot">
                <span className="timeline-foot-line" aria-hidden="true" />
                <span>END OF TRACE</span>
              </div>
            </aside>
          </div>
        </main>
      </div>

      <footer className="page-footer">
        <span>AVIATION PREDICTIVE INTELLIGENCE</span>
        <span>STATIC REPLAY · READ ONLY</span>
      </footer>
    </div>
  )
}

function Header() {
  return (
    <header className="topbar">
      <a className="brand" href="#main-content" aria-label="Aviation intelligence home">
        <span className="brand-mark" aria-hidden="true">
          <span>A</span>
        </span>
        <span className="brand-name">
          AVIATION <strong>INTELLIGENCE</strong>
        </span>
      </a>
      <div className="topbar-state">
        <span className="topbar-light" aria-hidden="true" />
        LOCAL REPLAY
      </div>
    </header>
  )
}

export default App

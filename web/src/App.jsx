import { useEffect, useState } from 'react'
import './App.css'
import { CASE_IDS, loadCaseBundle } from './caseData.js'
import CaseExplorer from './CaseExplorer.jsx'

const CASE_PRESENTATION = {
  critical_missing_evidence: {
    name: 'Critical / missing evidence',
    shortName: 'Critical / missing evidence',
  },
  normal: {
    name: 'Normal operations',
    shortName: 'Normal operations',
  },
}

const CASES = CASE_IDS.map((id) => ({ id, ...CASE_PRESENTATION[id] }))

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
        const payload = await loadCaseBundle(
          `${import.meta.env.BASE_URL}cases.json`,
          { signal: controller.signal },
        )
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

      <main id="main-content" className="case-workspace">
          <div className="workspace-heading">
            <div>
              <p className="eyebrow">Aviation incident review</p>
              <p className="case-reference">
                Case ID <span>{selectedCase.case_id}</span>
              </p>
            </div>
            <span className="schema-label">
              Fixture schema {caseBundle.schema_version}
            </span>
          </div>

          <div className="incident-topline">
            <section
              className="incident-summary"
              aria-labelledby="incident-heading"
              data-severity={selectedCase.severity}
            >
              <div className="incident-summary-heading">
                <div>
                  <p className="eyebrow">Selected incident</p>
                  <h1 id="incident-heading">
                    {selectedCase.severity === 'critical'
                      ? 'Critical anomaly'
                      : 'Normal operations'}
                  </h1>
                </div>
                <span className={`incident-state${selectedCase.severity === 'critical' ? ' incident-state--critical' : ' incident-state--normal'}`}>
                  {formatResult('review_status', selectedCase.review_status)}
                </span>
              </div>
              <div className="incident-facts">
                <div>
                  <span>Diagnosis</span>
                  <strong>{diagnosisTitle}</strong>
                </div>
              </div>
            </section>

            <section className="scenario-selector" aria-labelledby="scenario-heading">
              <div className="scenario-selector-heading">
                <h2 id="scenario-heading">Scenarios</h2>
                <span>{CASES.length} cases</span>
              </div>
              <nav className="scenario-cards" aria-label="Select a review scenario">
                {CASES.map((item) => {
                  const caseData = caseBundle.cases[item.id]
                  const isSelected = selectedCaseId === item.id
                  const outcome = [
                    caseData.severity,
                    caseData.diagnosis_called ? 'diagnosis called' : 'diagnosis skipped',
                    caseData.review_status,
                  ].join(' · ')

                  return (
                    <button
                      className={`scenario-card${isSelected ? ' is-selected' : ''}`}
                      type="button"
                      key={item.id}
                      aria-pressed={isSelected}
                      aria-label={`${item.name}, ${caseData.severity} severity, ${caseData.review_status}`}
                      onClick={() => setSelectedCaseId(item.id)}
                    >
                      <span className={`scenario-severity scenario-severity--${caseData.severity}`}>
                        {caseData.severity}
                      </span>
                      <span className="scenario-card-title">{item.shortName}</span>
                      <span className="scenario-card-outcome">{outcome}</span>
                    </button>
                  )
                })}
              </nav>
            </section>
          </div>

          <div className="workspace-grid">
            <div className="primary-column">
              <CaseExplorer key={selectedCase.case_id} fixture={selectedCase} />

              <HandoffPanel selectedCase={selectedCase} />

              <details className="timeline-panel trace-drawer">
                <summary className="trace-drawer-summary">
                  <span>
                    <span className="eyebrow">Recorded sequence</span>
                    <span className="trace-drawer-title">Recorded event trace</span>
                  </span>
                  <span className="trace-drawer-count">
                    {String(selectedCase.trace_events.length).padStart(2, '0')} events
                  </span>
                </summary>
                <div className="trace-drawer-content">
                  <p className="timeline-intro">
                    Verbatim fixture events in recorded order. No timestamps supplied.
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
                    <span>End of recorded trace</span>
                  </div>
                </div>
              </details>

              <section
                className="results-panel"
                aria-labelledby="results-heading"
              >
                <div className="section-heading">
                  <div>
                    <p className="eyebrow">Behavior check</p>
                    <h2 id="results-heading">Expected vs actual</h2>
                  </div>
                </div>

                <div className="results-table-wrap">
                  <table className="results-table">
                    <thead>
                      <tr>
                        <th scope="col">Check</th>
                        <th scope="col">Expected</th>
                        <th scope="col">Actual</th>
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
                    <span className="eyebrow">Source output</span>
                    <span className="raw-title">View raw case JSON</span>
                  </span>
                  <span className="raw-toggle" aria-hidden="true">+</span>
                </summary>
                <pre>
                  <code>{JSON.stringify(selectedCase, null, 2)}</code>
                </pre>
              </details>
            </div>
          </div>
      </main>

      <footer className="page-footer">
          <span>Aviation incident review</span>
          <span>Static replay · read only</span>
      </footer>
    </div>
  )
}

function Header() {
  return (
    <header className="topbar">
      <a className="brand" href="#main-content" aria-label="Aviation intelligence home">
          <svg
            className="aircraft-mark"
            viewBox="0 0 96 52"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M47 3c-3 2-4 8-4 15L13 27c-3 1-3 4 0 5l30-4 1 11-11 7 1 2 14-5 14 5 1-2-11-7 1-11 30 4c3-1 3-4 0-5L53 18c0-7-1-13-4-15z" />
            <path d="M18 37h60" />
          </svg>
          <span className="brand-name">
            Aviation <strong>incident review</strong>
            <small>Illustrative aircraft silhouette</small>
          </span>
      </a>
      <div className="topbar-state">
          <span className="topbar-state-mark" aria-hidden="true" />
          Read-only review
      </div>
    </header>
  )
}

function HandoffPanel({ selectedCase }) {
  const isCritical = selectedCase.severity === 'critical'

  return (
    <section className="handoff-panel" aria-labelledby="handoff-heading">
      <div className="handoff-heading">
          <div>
            <p className="eyebrow">Read-only summary</p>
            <h2 id="handoff-heading">Engineer handoff</h2>
          </div>
          <span className="handoff-state">
            {formatResult('review_status', selectedCase.review_status)}
          </span>
      </div>

      {isCritical ? (
          <div className="handoff-lines">
            <p><strong>Flagged —</strong> critical anomaly</p>
            <p><strong>Unconfirmed —</strong> cause</p>
            <p>
              <strong>What an engineer would verify —</strong> readings, units,
              threshold decision, and supporting evidence.
            </p>
            <p className="handoff-guidance">
              Guidance, not a recorded action.
            </p>
          </div>
      ) : (
          <div className="normal-handoff">
            <h3>No engineer review is required in this fixture.</h3>
            <p>
              The recorded fields show normal severity, no diagnosis call, and a
              review status of not required.
            </p>
            <code>
              severity: {selectedCase.severity} · diagnosis_called: {String(selectedCase.diagnosis_called)} · review_status: {selectedCase.review_status}
            </code>
          </div>
      )}

      <details className="review-guidance">
          <summary>What would a reviewer verify?</summary>
          <p>Guidance only — these are not completed checks.</p>
          <ul>
            <li>Sensor reading and unit associated with the anomaly.</li>
            <li>The applicable threshold and how the decision was made.</li>
            <li>Cited evidence supporting or contradicting the proposed cause.</li>
          </ul>
      </details>
    </section>
  )
}

export default App

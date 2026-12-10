import { useRef, useState } from 'react'
import CaseNetwork from './CaseNetwork.jsx'
import CaseStory from './CaseStory.jsx'
import SensorAnalysis from './SensorAnalysis.jsx'
import WorkflowDiagram from './WorkflowDiagram.jsx'

const TABS = [
  { id: 'sensor', label: 'Sensor Analysis' },
  { id: 'story', label: 'Case Story' },
  { id: 'explore', label: 'Case Network' },
  { id: 'workflow', label: 'Workflow Replay' },
]

function CaseExplorer({ fixture }) {
  const [activeTab, setActiveTab] = useState('sensor')
  const [selectedSampleIndex, setSelectedSampleIndex] = useState(0)
  const [linkedChapter, setLinkedChapter] = useState(null)
  const tabRefs = useRef([])

  function jumpToSensor(sampleIndex, chapter) {
    setSelectedSampleIndex(sampleIndex)
    setLinkedChapter(chapter)
    setActiveTab('sensor')
    tabRefs.current[0]?.focus()
  }

  function handleTabKeyDown(event, index) {
    let nextIndex
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = TABS.length - 1
    else return

    event.preventDefault()
    setActiveTab(TABS[nextIndex].id)
    tabRefs.current[nextIndex]?.focus()
  }

  return (
    <section
      className={`case-explorer${activeTab === 'sensor' ? ' case-explorer--sensor' : ''}`}
      aria-label="Case exploration views"
    >
      <div className="case-view-tabs" role="tablist" aria-label="Case views">
        {TABS.map((tab, index) => {
          const isActive = activeTab === tab.id
          return (
            <button
              aria-controls={`${tab.id}-panel`}
              aria-selected={isActive}
              id={`${tab.id}-tab`}
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              ref={(element) => { tabRefs.current[index] = element }}
              role="tab"
              tabIndex={isActive ? 0 : -1}
              type="button"
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      <div
        aria-labelledby="sensor-tab"
        className="case-view-panel"
        hidden={activeTab !== 'sensor'}
        id="sensor-panel"
        role="tabpanel"
        tabIndex={0}
      >
        <SensorAnalysis
          fixture={fixture}
          linkedChapter={linkedChapter}
          onSelectSample={(index) => {
            setSelectedSampleIndex(index)
            setLinkedChapter(null)
          }}
          selectedSampleIndex={selectedSampleIndex}
        />
      </div>
      <div
        aria-labelledby="story-tab"
        className="case-view-panel"
        hidden={activeTab !== 'story'}
        id="story-panel"
        role="tabpanel"
        tabIndex={0}
      >
        <CaseStory fixture={fixture} onJumpToSensor={jumpToSensor} />
      </div>
      <div
        aria-labelledby="explore-tab"
        className="case-view-panel"
        hidden={activeTab !== 'explore'}
        id="explore-panel"
        role="tabpanel"
        tabIndex={0}
      >
        <CaseNetwork key={fixture.case_id} fixture={fixture} />
      </div>
      <div
        aria-labelledby="workflow-tab"
        className="case-view-panel"
        hidden={activeTab !== 'workflow'}
        id="workflow-panel"
        role="tabpanel"
        tabIndex={0}
      >
        <WorkflowDiagram key={fixture.case_id} fixture={fixture} />
      </div>
    </section>
  )
}

export default CaseExplorer

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  getWorkflowGraph,
  getWorkflowLayoutBounds,
  getWorkflowRoute,
  NOT_CAPTURED,
  WORKFLOW_LAYOUT,
} from './workflowGraph.js'

const WORLD_WIDTH = WORKFLOW_LAYOUT.width
const WORLD_HEIGHT = WORKFLOW_LAYOUT.height
const MIN_ZOOM = 0.4
const MAX_ZOOM = 1.5

function FixtureFields({ title, fields, fixture }) {
  return (
    <section className="inspector-fields" aria-label={title}>
      <h4>{title}</h4>
      {fields.length > 0 ? (
        <dl>
          {fields.map((field) => {
            const value = fixture[field]

            return (
              <div className="inspector-field" key={field}>
                <dt>{field}</dt>
                <dd>
                  {value === undefined
                    ? NOT_CAPTURED
                    : Array.isArray(value)
                      ? value.length > 0
                        ? (
                            <ul>
                              {value.map((event, index) => (
                                <li key={`${event}-${index}`}>{event}</li>
                              ))}
                            </ul>
                          )
                        : '[]'
                      : String(value)}
                </dd>
              </div>
            )
          })}
        </dl>
      ) : (
        <p>{NOT_CAPTURED}</p>
      )}
    </section>
  )
}

function WorkflowDiagram({ fixture }) {
  const graph = useMemo(() => getWorkflowGraph(fixture), [fixture])
  const routeSteps = useMemo(() => getWorkflowRoute(fixture), [fixture])
  const [activeIndex, setActiveIndex] = useState(0)
  const [inspectedNodeId, setInspectedNodeId] = useState('')
  const [inspectorOpen, setInspectorOpen] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [layoutReady, setLayoutReady] = useState(false)
  const viewportRef = useRef(null)
  const viewportSizeRef = useRef({ width: 0, height: 0 })
  const cameraRef = useRef({ zoom, pan })
  const layoutReadyRef = useRef(false)
  const manualViewRef = useRef(false)
  const nodeButtonRefs = useRef(new Map())
  const dragRef = useRef(null)

  const activeStep = routeSteps[activeIndex]
  const inspectedNode =
    graph.nodes.find((node) => node.id === inspectedNodeId) ?? null
  const routeIndexByNode = new Map(
    routeSteps.map((step, index) => [step.id, index]),
  )

  useEffect(() => {
    cameraRef.current = { zoom, pan }
  }, [pan, zoom])

  const fitToView = useCallback((size = viewportSizeRef.current) => {
    if (size.width <= 0 || size.height <= 0 || graph.nodes.length === 0) {
      return
    }

    const bounds = getWorkflowLayoutBounds(graph.nodes)
    const graphWidth = bounds.maxX - bounds.minX
    const graphHeight = bounds.maxY - bounds.minY
    const fittedZoom = Math.min(
      (size.width - 48) / graphWidth,
      (size.height - 48) / graphHeight,
      1.15,
    )
    const nextZoom = Math.max(MIN_ZOOM, fittedZoom)

    manualViewRef.current = false
    setZoom(nextZoom)
    setPan({
      x: size.width / 2 - ((bounds.minX + bounds.maxX) / 2) * nextZoom,
      y: size.height / 2 - ((bounds.minY + bounds.maxY) / 2) * nextZoom,
    })
    layoutReadyRef.current = true
    setLayoutReady(true)
  }, [graph.nodes])

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return undefined

    const observer = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect
      if (width <= 0 || height <= 0) return

      const previousSize = viewportSizeRef.current
      viewportSizeRef.current = { width, height }
      if (!layoutReadyRef.current || !manualViewRef.current) {
        fitToView({ width, height })
      } else {
        const currentCamera = cameraRef.current
        const centerX =
          (previousSize.width / 2 - currentCamera.pan.x) /
          currentCamera.zoom
        const centerY =
          (previousSize.height / 2 - currentCamera.pan.y) /
          currentCamera.zoom
        setPan({
          x: width / 2 - centerX * currentCamera.zoom,
          y: height / 2 - centerY * currentCamera.zoom,
        })
      }
    })

    observer.observe(viewport)
    return () => {
      observer.disconnect()
    }
  }, [fitToView])

  useEffect(() => {
    if (!isPlaying || activeIndex >= routeSteps.length - 1) {
      return undefined
    }

    const timer = window.setTimeout(() => {
      const nextIndex = activeIndex + 1
      setActiveIndex(nextIndex)
      setInspectedNodeId(routeSteps[nextIndex].id)
      setInspectorOpen(true)

      if (nextIndex >= routeSteps.length - 1) {
        setIsPlaying(false)
      }
    }, 1100)

    return () => window.clearTimeout(timer)
  }, [activeIndex, isPlaying, routeSteps])

  function registerNodeRef(nodeId, layout, element) {
    const refs = nodeButtonRefs.current.get(nodeId) ?? {}
    if (element) {
      refs[layout] = element
    } else {
      delete refs[layout]
    }
    nodeButtonRefs.current.set(nodeId, refs)
  }

  function selectNode(node, event) {
    setIsPlaying(false)
    setInspectedNodeId(node.id)
    setInspectorOpen(true)

    const routeIndex = routeIndexByNode.get(node.id)
    if (routeIndex !== undefined) {
      setActiveIndex(routeIndex)
    }

    if (event?.currentTarget) {
      event.currentTarget.focus()
    }
  }

  function selectReplayStep(index) {
    const nextIndex = Math.max(0, Math.min(index, routeSteps.length - 1))
    const step = routeSteps[nextIndex]

    setIsPlaying(false)
    setActiveIndex(nextIndex)
    setInspectedNodeId(step.id)
    setInspectorOpen(true)
  }

  function togglePlay() {
    if (isPlaying) {
      setIsPlaying(false)
      return
    }

    if (activeIndex >= routeSteps.length - 1) {
      setActiveIndex(0)
      setInspectedNodeId(routeSteps[0].id)
    }
    setInspectorOpen(true)
    setIsPlaying(true)
  }

  function closeInspector() {
    setInspectorOpen(false)
    window.requestAnimationFrame(() => {
      const refs = nodeButtonRefs.current.get(inspectedNodeId)
      const focusedNode = [refs?.desktop, refs?.mobile].find(
        (button) =>
          button?.isConnected && button.getClientRects().length > 0,
      )
      focusedNode?.focus()
    })
  }

  function changeZoom(nextZoom, clientPoint) {
    const viewport = viewportRef.current
    if (!viewport) {
      return
    }

    const bounds = viewport.getBoundingClientRect()
    const point = clientPoint ?? {
      x: bounds.width / 2,
      y: bounds.height / 2,
    }
    const boundedZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextZoom))
    const worldX = (point.x - pan.x) / zoom
    const worldY = (point.y - pan.y) / zoom

    manualViewRef.current = true
    setZoom(boundedZoom)
    setPan({
      x: point.x - worldX * boundedZoom,
      y: point.y - worldY * boundedZoom,
    })
  }

  function handleWheel(event) {
    event.preventDefault()
    const bounds = viewportRef.current.getBoundingClientRect()
    changeZoom(zoom * (event.deltaY < 0 ? 1.1 : 0.9), {
      x: event.clientX - bounds.left,
      y: event.clientY - bounds.top,
    })
  }

  function handlePointerDown(event) {
    if (
      event.target.closest('.workflow-canvas-node') ||
      event.target.closest('.canvas-view-controls') ||
      (event.button !== 0 && event.pointerType !== 'touch')
    ) {
      return
    }

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      panX: pan.x,
      panY: pan.y,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    setIsDragging(true)
  }

  function handlePointerMove(event) {
    if (dragRef.current?.pointerId !== event.pointerId) {
      return
    }

    manualViewRef.current = true
    setPan({
      x: dragRef.current.panX + event.clientX - dragRef.current.startX,
      y: dragRef.current.panY + event.clientY - dragRef.current.startY,
    })
  }

  function stopDragging() {
    dragRef.current = null
    setIsDragging(false)
  }

  function resetView() {
    fitToView()
  }

  function renderNodeButton(node, layout) {
    const isActive = activeStep?.id === node.id
    const isInspected = inspectedNodeId === node.id
    const routeIndex = routeIndexByNode.get(node.id)
    const displayIndex = routeIndex === undefined
      ? '–'
      : String(routeIndex + 1).padStart(2, '0')

    return (
      <button
        className={[
          'workflow-canvas-node',
          node.active ? 'is-route-active' : 'is-route-inactive',
          isActive ? 'is-current-step' : '',
          isInspected ? 'is-inspected' : '',
          `workflow-canvas-node--${node.lane}`,
        ]
          .filter(Boolean)
          .join(' ')}
        key={`${layout}-${node.id}`}
        type="button"
        aria-pressed={isInspected}
        aria-current={isActive ? 'step' : undefined}
        aria-label={`${node.label}. ${node.status}. ${isInspected ? 'Inspector open.' : 'Inspect stage.'}`}
        onClick={(event) => selectNode(node, event)}
        ref={(element) => registerNodeRef(node.id, layout, element)}
        style={
          layout === 'desktop'
            ? {
                left: `${node.x}px`,
                top: `${node.y}px`,
                width: `${node.width}px`,
                minHeight: `${node.height}px`,
              }
            : undefined
        }
      >
        {layout === 'desktop' ? (
          <>
            <span className="workflow-node-index">
              {displayIndex}
            </span>
            <span className="workflow-node-copy">
              <span className="workflow-node-label">{node.label}</span>
              <span className="workflow-node-status">{node.status}</span>
            </span>
            <span className="workflow-node-cue" aria-hidden="true">›</span>
          </>
        ) : (
          <>
            <span className="workflow-node-index">
              {displayIndex}
            </span>
            <span className="workflow-node-copy">
              <span className="workflow-node-label">{node.label}</span>
              <span className="workflow-node-status">{node.status}</span>
            </span>
            <span className="workflow-node-cue">Inspect <span aria-hidden="true">›</span></span>
          </>
        )}
      </button>
    )
  }

  return (
    <section className="workflow-panel" aria-labelledby="workflow-heading">
      <div className="section-heading workflow-heading">
        <div>
          <p className="eyebrow">Secondary view · conceptual sequence</p>
          <h2 id="workflow-heading">Workflow Replay</h2>
        </div>
        <span className={`workflow-route-label workflow-route-label--${graph.branch ?? 'unknown'}`}>
          {graph.label}
        </span>
      </div>
      <p className="workflow-intro">
        Fixture-derived stages. Recorded trace events remain verbatim and separate.
      </p>

      <div className="workflow-replay" aria-label="Replay controls">
        <div className="workflow-replay-heading">
          <div>
            <p className="eyebrow">Replay</p>
            <p className="workflow-replay-caption">
              Conceptual route · no timestamps
            </p>
          </div>
          <span className="workflow-replay-count">
            {String(activeIndex + 1).padStart(2, '0')} / {String(routeSteps.length).padStart(2, '0')}
          </span>
        </div>
        <div className="workflow-replay-controls">
          <button
            type="button"
            aria-label="Previous replay step"
            onClick={() => selectReplayStep(activeIndex - 1)}
            disabled={activeIndex === 0}
          >
            ‹
          </button>
          <button
            className="workflow-play-button"
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause replay' : 'Play replay'}
          >
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            aria-label="Next replay step"
            onClick={() => selectReplayStep(activeIndex + 1)}
            disabled={activeIndex >= routeSteps.length - 1}
          >
            ›
          </button>
          <input
            className="workflow-replay-scrubber"
            type="range"
            min="0"
            max={routeSteps.length - 1}
            step="1"
            value={activeIndex}
            aria-label="Replay progress"
            aria-valuetext={`${activeIndex + 1} of ${routeSteps.length}: ${activeStep.label}`}
            onChange={(event) => selectReplayStep(Number(event.target.value))}
          />
        </div>
      </div>

      <div className="workflow-content">
        <div className="workflow-canvas-column">
          <div
            className={`workflow-canvas-viewport${isDragging ? ' is-dragging' : ''}`}
            data-layout-ready={layoutReady}
            aria-label="Interactive workflow graph"
            role="group"
            ref={viewportRef}
            style={{ visibility: layoutReady ? 'visible' : 'hidden' }}
            onWheel={handleWheel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={stopDragging}
            onPointerCancel={stopDragging}
          >
            <div className="workflow-canvas-toolbar">
              <p className="workflow-canvas-hint">
                Drag to pan · Scroll or use controls to zoom
              </p>
              <div className="canvas-view-controls" aria-label="Canvas view controls">
                <button
                  type="button"
                  aria-label="Zoom out"
                  onClick={() => changeZoom(zoom / 1.2)}
                >
                  −
                </button>
                <button
                  type="button"
                  aria-label="Zoom in"
                  onClick={() => changeZoom(zoom * 1.2)}
                >
                  +
                </button>
                <button type="button" onClick={fitToView}>Fit to view</button>
                <button type="button" onClick={resetView}>Reset view</button>
              </div>
            </div>
            <div
              className="workflow-canvas-world"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                '--workflow-zoom': zoom,
              }}
            >
              <svg
                className="workflow-edges"
                width={WORLD_WIDTH}
                height={WORLD_HEIGHT}
                viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
                aria-hidden="true"
                focusable="false"
              >
                <defs>
                  <marker
                    id="workflow-arrow"
                    markerWidth="7"
                    markerHeight="7"
                    refX="6"
                    refY="3.5"
                    orient="auto"
                  >
                    <path d="M0 0 7 3.5 0 7z" />
                  </marker>
                </defs>
                <text className="workflow-lane-label" x="770" y="17">
                  Normal route
                </text>
                <text className="workflow-lane-label" x="650" y="215">
                  Critical route
                </text>
                {graph.edges.map((edge) => (
                  <g
                    className={`workflow-edge workflow-edge--${edge.branch}${edge.active ? ' is-active' : ' is-inactive'}`}
                    key={edge.id}
                  >
                    <path d={edge.path} markerEnd="url(#workflow-arrow)" />
                  </g>
                ))}
              </svg>
              {graph.nodes.map((node) =>
                renderNodeButton(node, 'desktop'),
              )}
            </div>
          </div>

          <ol className="workflow-mobile-route" aria-label="Selected conceptual route">
            {routeSteps.map((node, index) => (
              <li className="workflow-mobile-step" key={node.id}>
                {index > 0 && (
                  <span className="workflow-mobile-connector" aria-hidden="true">↓</span>
                )}
                {renderNodeButton(node, 'mobile')}
              </li>
            ))}
          </ol>

        </div>

        {inspectorOpen && inspectedNode && (
          <aside
            className={`workflow-inspector${inspectedNode.x > 900 ? ' workflow-inspector--left' : ' workflow-inspector--right'}`}
            aria-labelledby="workflow-inspector-title"
            aria-live="polite"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                closeInspector()
              }
            }}
          >
            <div className="workflow-inspector-header">
              <div>
                <p className="eyebrow">Stage inspector</p>
                <h3 id="workflow-inspector-title">{inspectedNode.label}</h3>
              </div>
              <button
                className="workflow-inspector-close"
                type="button"
                onClick={closeInspector}
              >
                Close
              </button>
            </div>
            <section className="workflow-inspector-section">
              <h4>Actual recorded data</h4>
              <FixtureFields
                title="Inputs from fixture"
                fields={inspectedNode.inputFields}
                fixture={fixture}
              />
              <FixtureFields
                title="Outputs from fixture"
                fields={inspectedNode.outputFields}
                fixture={fixture}
              />
            </section>
            <section className="workflow-inspector-section">
              <h4>Inferred route</h4>
              <p>
                {inspectedNode.active
                  ? `This stage is on the selected ${graph.label.toLowerCase()}.`
                  : 'This stage belongs to the inactive branch for this fixture.'}
              </p>
              <p><strong>Stage status:</strong> {inspectedNode.status}</p>
              <p><strong>Conceptual next step:</strong> {inspectedNode.next}</p>
            </section>
            <section className="workflow-inspector-section">
              <h4>Not captured in this replay</h4>
              <p>{inspectedNode.notCaptured || NOT_CAPTURED}</p>
            </section>
            {inspectedNode.id === 'engineer-review' && graph.branch === 'critical' && (
              <section className="workflow-inspector-section inspector-handoff">
                <h4>Engineer handoff</h4>
                <p><strong>Flagged —</strong> critical anomaly</p>
                <p><strong>Unconfirmed —</strong> cause</p>
                <p>
                  <strong>What an engineer would verify —</strong> readings,
                  units, threshold decision, and supporting evidence.
                </p>
                <p className="handoff-guidance">
                  Guidance, not a recorded action.
                </p>
              </section>
            )}
          </aside>
        )}
      </div>
    </section>
  )
}

export default WorkflowDiagram

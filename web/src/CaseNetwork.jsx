import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  getCaseNetwork,
  getNetworkBounds,
  NETWORK_LAYOUT,
  NOT_CAPTURED,
} from './caseNetwork.js'

const INITIAL_CAMERA = {
  zoom: 1,
  pan: { x: 0, y: 0 },
}

const INITIAL_FILTERS = {
  facts: true,
  agents: true,
  review: true,
}

function FixtureFields({ title, fields, fixture }) {
  return (
    <section className="network-inspector-section">
      <h4>{title}</h4>
      {fields.length > 0 ? (
        <dl className="network-fields">
          {fields.map((field) => {
            const value = fixture[field]

            return (
              <div className="network-field" key={field}>
                <dt>{field}</dt>
                <dd>
                  {value === undefined
                    ? NOT_CAPTURED
                    : Array.isArray(value)
                      ? value.length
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

function CaseNetwork({ fixture }) {
  const graph = useMemo(() => getCaseNetwork(fixture), [fixture])
  const [filters, setFilters] = useState(INITIAL_FILTERS)
  const [focusedNodeId, setFocusedNodeId] = useState('')
  const [camera, setCamera] = useState(INITIAL_CAMERA)
  const [layoutReady, setLayoutReady] = useState(false)
  const viewportRef = useRef(null)
  const viewportSizeRef = useRef({ width: 0, height: 0 })
  const cameraRef = useRef(camera)
  const layoutReadyRef = useRef(false)
  const viewModeRef = useRef('fit')
  const dragRef = useRef(null)
  const nodeButtonRefs = useRef(new Map())

  useEffect(() => {
    cameraRef.current = camera
  }, [camera])

  const focusedNode =
    graph.nodes.find((node) => node.id === focusedNodeId) ?? null
  const visibleNodes = graph.nodes.filter((node) => {
    if (node.category === 'fact') return filters.facts
    if (node.category === 'agent') return filters.agents
    if (node.category === 'review') return filters.review
    return true
  })
  const visibleNodeIds = new Set(visibleNodes.map((node) => node.id))
  const visibleEdges = graph.edges.filter(
    (edge) => visibleNodeIds.has(edge.from) && visibleNodeIds.has(edge.to),
  )
  const focusedNeighborIds = new Set(
    focusedNodeId
      ? visibleEdges
          .filter(
            (edge) => edge.from === focusedNodeId || edge.to === focusedNodeId,
          )
          .map((edge) =>
            edge.from === focusedNodeId ? edge.to : edge.from,
          )
      : [],
  )
  const connectedRelations = focusedNode
    ? visibleEdges.filter(
        (edge) =>
          edge.from === focusedNode.id || edge.to === focusedNode.id,
      )
    : []

  const fitToView = useCallback((size = viewportSizeRef.current) => {
    if (size.width <= 0 || size.height <= 0 || graph.nodes.length === 0) {
      return
    }

    const bounds = getNetworkBounds(graph.nodes)
    const padding = 44
    const fitScale = Math.min(
      (size.width - padding * 2) / (bounds.maxX - bounds.minX),
      (size.height - padding * 2) / (bounds.maxY - bounds.minY),
    )
    const centerX = (bounds.minX + bounds.maxX) / 2
    const centerY = (bounds.minY + bounds.maxY) / 2

    viewModeRef.current = 'fit'
    setCamera({
      zoom: fitScale,
      pan: {
        x: size.width / 2 - centerX * fitScale,
        y: size.height / 2 - centerY * fitScale,
      },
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
      if (!layoutReadyRef.current || viewModeRef.current === 'fit') {
        fitToView({ width, height })
      } else {
        const currentCamera = cameraRef.current
        const centerX =
          (previousSize.width / 2 - currentCamera.pan.x) /
          currentCamera.zoom
        const centerY =
          (previousSize.height / 2 - currentCamera.pan.y) /
          currentCamera.zoom
        setCamera((current) => ({
          ...current,
          pan: {
            x: width / 2 - centerX * current.zoom,
            y: height / 2 - centerY * current.zoom,
          },
        }))
      }
    })

    observer.observe(viewport)
    return () => observer.disconnect()
  }, [fitToView])

  function registerNodeRef(nodeId, layout, element) {
    const refs = nodeButtonRefs.current.get(nodeId) ?? {}
    if (element) refs[layout] = element
    else delete refs[layout]
    nodeButtonRefs.current.set(nodeId, refs)
  }

  function selectNode(node, event) {
    setFocusedNodeId(node.id)
    event.currentTarget.focus()
  }

  function clearFocus(restoreFocus = false) {
    const previousNodeId = focusedNodeId
    setFocusedNodeId('')
    if (restoreFocus && previousNodeId) {
      window.requestAnimationFrame(() => {
        const refs = nodeButtonRefs.current.get(previousNodeId)
        const target = [refs?.desktop, refs?.mobile].find(
          (button) =>
            button?.isConnected && button.getClientRects().length > 0,
        )
        target?.focus()
      })
    }
  }

  function toggleFilter(filter) {
    setFilters((current) => ({ ...current, [filter]: !current[filter] }))
    clearFocus(false)
  }

  function zoomAt(factor, clientX, clientY) {
    const viewport = viewportRef.current
    const size = viewportSizeRef.current
    if (!viewport || size.width <= 0 || size.height <= 0) return

    const rect = viewport.getBoundingClientRect()
    const pointX = clientX - rect.left
    const pointY = clientY - rect.top
    const currentCamera = cameraRef.current
    const worldX = (pointX - currentCamera.pan.x) / currentCamera.zoom
    const worldY = (pointY - currentCamera.pan.y) / currentCamera.zoom
    const nextZoom = Math.max(
      0.25,
      Math.min(2.5, currentCamera.zoom * factor),
    )

    viewModeRef.current = 'manual'
    setCamera({
      zoom: nextZoom,
      pan: {
        x: pointX - worldX * nextZoom,
        y: pointY - worldY * nextZoom,
      },
    })
  }

  function zoomFromCenter(factor) {
    const rect = viewportRef.current?.getBoundingClientRect()
    if (!rect) return
    zoomAt(factor, rect.left + rect.width / 2, rect.top + rect.height / 2)
  }

  function handleWheel(event) {
    event.preventDefault()
    zoomAt(
      event.deltaY < 0 ? 1.12 : 1 / 1.12,
      event.clientX,
      event.clientY,
    )
  }

  function handlePointerDown(event) {
    if (
      event.target.closest('.network-node') ||
      event.target.closest('.network-controls') ||
      (event.button !== 0 && event.pointerType !== 'touch')
    ) {
      return
    }

    dragRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      camera: cameraRef.current,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function handlePointerMove(event) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return

    const deltaX = event.clientX - drag.x
    const deltaY = event.clientY - drag.y
    viewModeRef.current = 'manual'
    setCamera({
      zoom: drag.camera.zoom,
      pan: {
        x: drag.camera.pan.x + deltaX,
        y: drag.camera.pan.y + deltaY,
      },
    })
  }

  function stopDragging() {
    dragRef.current = null
  }

  function renderNode(node, layout = 'desktop') {
    const isFocused = focusedNodeId === node.id
    const isNeighbor = focusedNeighborIds.has(node.id)
    const isDimmed = focusedNodeId && !isFocused && !isNeighbor

    return (
      <button
        className={`network-node network-node--${node.category}${isFocused ? ' is-focused' : ''}${isDimmed ? ' is-dimmed' : ''}`}
        type="button"
        key={`${layout}-${node.id}`}
        aria-pressed={isFocused}
        aria-label={`${node.title}. ${node.status}. Select to focus its immediate connections.`}
        onClick={(event) => selectNode(node, event)}
        ref={(element) => registerNodeRef(node.id, layout, element)}
        style={
          layout === 'desktop'
            ? {
                width: `${node.width}px`,
                height: `${node.height}px`,
              }
            : undefined
        }
      >
        <span className="network-node-kicker">
          {node.category === 'agent' ? 'Conceptual agent role' : node.category}
        </span>
        <span className="network-node-title">{node.title}</span>
        <span className="network-node-status">{node.status}</span>
      </button>
    )
  }

  return (
    <section className="case-network-panel" aria-labelledby="case-network-heading">
      <div className="network-heading">
        <div>
          <p className="network-kicker">Explore</p>
          <h2 id="case-network-heading">Aviation case network</h2>
          <p className="network-subtitle">
            Fixture facts and conceptual roles are labeled separately.
          </p>
        </div>
        <div className="network-focus-summary" aria-live="polite">
          {focusedNode
            ? `Focused: ${focusedNode.title}`
            : 'Select a node to isolate its connections'}
        </div>
      </div>

      <div className="network-toolbar">
        <fieldset className="network-filters">
          <legend>Show</legend>
          <label>
            <input
              type="checkbox"
              checked={filters.facts}
              onChange={() => toggleFilter('facts')}
            />
            Case facts
          </label>
          <label>
            <input
              type="checkbox"
              checked={filters.agents}
              onChange={() => toggleFilter('agents')}
            />
            Agent roles
          </label>
          <label>
            <input
              type="checkbox"
              checked={filters.review}
              onChange={() => toggleFilter('review')}
            />
            Review
          </label>
        </fieldset>
        <div className="network-controls" aria-label="Network controls">
          <button
            type="button"
            onClick={() => clearFocus(true)}
            disabled={!focusedNodeId}
          >
            Reset focus
          </button>
          <button type="button" onClick={() => zoomFromCenter(1.2)} aria-label="Zoom in">
            +
          </button>
          <button type="button" onClick={() => zoomFromCenter(1 / 1.2)} aria-label="Zoom out">
            −
          </button>
          <button type="button" onClick={() => fitToView()}>Fit</button>
        </div>
      </div>

      <div className="network-viewport-frame">
        <div
          className="network-viewport"
          ref={viewportRef}
          data-layout-ready={layoutReady}
          aria-label="Interactive case network"
          role="group"
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={stopDragging}
          onPointerCancel={stopDragging}
        >
          <div
            className="network-world"
            style={{
              width: `${NETWORK_LAYOUT.width}px`,
              height: `${NETWORK_LAYOUT.height}px`,
              transform: `translate(${camera.pan.x}px, ${camera.pan.y}px) scale(${camera.zoom})`,
              '--network-zoom': camera.zoom,
            }}
          >
            <svg
              className="network-svg"
              width={NETWORK_LAYOUT.width}
              height={NETWORK_LAYOUT.height}
              viewBox={`0 0 ${NETWORK_LAYOUT.width} ${NETWORK_LAYOUT.height}`}
              aria-hidden="true"
              focusable="false"
            >
              <defs>
                <marker
                  id="case-network-arrow"
                  markerWidth="8"
                  markerHeight="8"
                  refX="7"
                  refY="4"
                  orient="auto"
                >
                  <path d="M0 0 8 4 0 8z" />
                </marker>
              </defs>
              {visibleEdges.map((edge) => {
                const isConnected =
                  !focusedNodeId ||
                  edge.from === focusedNodeId ||
                  edge.to === focusedNodeId
                return (
                  <g
                    className={`network-edge${isConnected ? ' is-connected' : ' is-dimmed'}`}
                    key={edge.id}
                  >
                    <path d={edge.path} markerEnd="url(#case-network-arrow)" />
                    <foreignObject
                      x={edge.labelPosition.x - 105}
                      y={edge.labelPosition.y - 15}
                      width="210"
                      height="30"
                    >
                      <div className="network-edge-label">
                        <span>{edge.label}</span>
                        <small>{edge.relation}</small>
                      </div>
                    </foreignObject>
                  </g>
                )
              })}
            </svg>
            {visibleNodes.map((node) => {
              return (
                <div
                  className="network-node-position"
                  key={node.id}
                  style={{ left: node.x, top: node.y }}
                >
                  {renderNode(node)}
                </div>
              )
            })}
          </div>
          {!layoutReady && (
            <p className="network-layout-status" role="status">
              Preparing centered case network…
            </p>
          )}
        </div>
      </div>

      <div className="network-mobile-layout" aria-label="Case network nodes">
        {visibleNodes.map((node) => (
          <div className="network-mobile-card" key={`mobile-${node.id}`}>
            {renderNode(node, 'mobile')}
            <p>{node.description}</p>
          </div>
        ))}
      </div>

      {focusedNode && (
        <aside className="network-inspector" aria-labelledby="network-inspector-heading">
          <div className="network-inspector-heading">
            <div>
              <p className="network-kicker">Selected connection</p>
              <h3 id="network-inspector-heading">{focusedNode.title}</h3>
            </div>
            <button type="button" onClick={() => clearFocus(true)}>Close</button>
          </div>
          <p className="network-inspector-status">
            <strong>Status:</strong> {focusedNode.status}
          </p>
          <p className="network-inspector-description">
            {focusedNode.description}
          </p>
          <FixtureFields
            title="Actual fixture inputs"
            fields={focusedNode.inputFields}
            fixture={fixture}
          />
          <FixtureFields
            title="Actual fixture outputs"
            fields={focusedNode.outputFields}
            fixture={fixture}
          />
          <section className="network-inspector-section">
            <h4>Immediate connections</h4>
            {connectedRelations.length ? (
              <ul className="network-relations">
                {connectedRelations.map((edge) => (
                  <li key={edge.id}>
                    <span>{edge.label}</span>
                    <small>{edge.relation}</small>
                  </li>
                ))}
              </ul>
            ) : (
              <p>No visible connected nodes under the current filters.</p>
            )}
          </section>
        </aside>
      )}
    </section>
  )
}

export default CaseNetwork

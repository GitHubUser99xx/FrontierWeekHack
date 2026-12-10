export const SENSOR_CHART = {
  width: 1000,
  height: 300,
  plot: {
    left: 50,
    right: 950,
    top: 22,
    bottom: 278,
  },
  domain: {
    min: 8,
    max: 11,
  },
}

export function createSensorChartTransform() {
  const { width, height, plot, domain } = SENSOR_CHART

  function xForSample(index, length) {
    const fraction = length > 1 ? index / (length - 1) : 0.5
    return plot.left + fraction * (plot.right - plot.left)
  }

  function yForValue(value) {
    return (
      plot.bottom -
      ((value - domain.min) / (domain.max - domain.min)) *
        (plot.bottom - plot.top)
    )
  }

  return {
    xForSample,
    yForValue,
    pointForSample(value, index, length) {
      const x = xForSample(index, length)
      const y = yForValue(value)
      return {
        x,
        y,
        left: `${(x / width) * 100}%`,
        top: `${(y / height) * 100}%`,
      }
    },
    pointFromPointer(clientX, clientY, bounds) {
      return {
        x: ((clientX - bounds.left) / bounds.width) * width,
        y: ((clientY - bounds.top) / bounds.height) * height,
      }
    },
  }
}

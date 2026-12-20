export interface MaxIterationsByNodeSizeAndConnectionCountInput {
  planeSize: number
  layers: number
  connectionCount: number
  effort: number
  maxIterations: number
}

export interface MaxIterationsByNodeSizeAndConnectionCountResult {
  maxIterationsIters: number
  baseSearchBudgetIters: number
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

export function computeMaxIterationsByNodeSizeAndConnectionCount(
  input: MaxIterationsByNodeSizeAndConnectionCountInput,
): MaxIterationsByNodeSizeAndConnectionCountResult {
  const planeSize =
    Number.isFinite(input.planeSize) && input.planeSize > 0
      ? input.planeSize
      : 0
  const layers =
    Number.isFinite(input.layers) && input.layers > 0 ? input.layers : 0
  const states = planeSize * layers
  const connectionCount =
    Number.isFinite(input.connectionCount) && input.connectionCount > 0
      ? input.connectionCount
      : 0
  const effort =
    Number.isFinite(input.effort) && input.effort >= 0 ? input.effort : 1
  const connectionFactor = Math.sqrt(connectionCount)
  const requestedMaxIterations = Number.isFinite(input.maxIterations)
    ? Math.max(1, input.maxIterations)
    : input.maxIterations === Number.POSITIVE_INFINITY
      ? Number.POSITIVE_INFINITY
      : 12_000_000

  const baseComputedMaxIterations = clamp(
    Math.round(states * (8 + 1.2 * connectionFactor)),
    150_000,
    12_000_000,
  )
  const computedMaxIters = clamp(
    Math.round(baseComputedMaxIterations * effort),
    150_000,
    12_000_000,
  )
  const minIterationBudgetIters = Number.isFinite(requestedMaxIterations)
    ? clamp(Math.round(requestedMaxIterations * 0.2), 150_000, 2_000_000)
    : 2_000_000
  const maxIterationsIters = Math.max(
    1,
    Math.min(
      requestedMaxIterations,
      Math.max(minIterationBudgetIters, computedMaxIters),
    ),
  )
  const baseSearchBudgetIters = clamp(
    Math.round(states * (10 + 0.8 * connectionFactor) * effort),
    50_000,
    4_000_000,
  )

  return {
    maxIterationsIters,
    baseSearchBudgetIters,
  }
}

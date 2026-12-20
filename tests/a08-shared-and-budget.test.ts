import { expect, test } from "bun:test"
import {
  type A08BreakoutSolverOutput,
  combineBreakoutAndInnerRoutes,
  getAnchorKey,
  pickExactSideInsetRect,
} from "../lib/HighDensitySolverA08/shared"
import { computeMaxIterationsByNodeSizeAndConnectionCount } from "../lib/maxIterationsByNodeSizeAndConnectionCount"
import type {
  HighDensityIntraNodeRoute,
  NodeWithPortPoints,
} from "../lib/types"

test("getAnchorKey normalizes negative zero coordinates consistently", () => {
  const keyNegZero = getAnchorKey({
    connectionName: "netA",
    x: -1e-12,
    y: 0,
    z: 0,
  })
  const keyPosZero = getAnchorKey({
    connectionName: "netA",
    x: 1e-12,
    y: 0,
    z: 0,
  })
  expect(keyNegZero).toBe(keyPosZero)
})

test("combineBreakoutAndInnerRoutes matches assigned endpoints across negative-zero and sub-epsilon rounding", () => {
  const node: NodeWithPortPoints = {
    capacityMeshNodeId: "cmn_0",
    center: { x: 0, y: 0 },
    width: 10,
    height: 10,
    portPoints: [
      { connectionName: "net1", x: -5, y: 0, z: 0 },
      { connectionName: "net1", x: 5, y: 1, z: 0 },
    ],
  }

  const breakoutOutput: A08BreakoutSolverOutput = {
    innerRect: {
      minX: -4,
      maxX: 4,
      minY: -4,
      maxY: 4,
      width: 8,
      height: 8,
      center: { x: 0, y: 0 },
    },
    innerNodeWithPortPoints: node,
    assignments: [],
    breakoutRoutes: [
      {
        anchorKey: "a1",
        side: "left",
        connectionName: "net1",
        original: { x: -5, y: 0, z: 0 },
        assigned: { x: -4, y: -1e-12, z: 0 },
        route: [
          { x: -5, y: 0, z: 0 },
          { x: -4, y: -1e-12, z: 0 },
        ],
      },
      {
        anchorKey: "a2",
        side: "right",
        connectionName: "net1",
        original: { x: 5, y: 1, z: 0 },
        assigned: { x: 4, y: 1.0000004, z: 0 },
        route: [
          { x: 5, y: 1, z: 0 },
          { x: 4, y: 1.0000004, z: 0 },
        ],
      },
    ],
  }

  const innerRoutes: HighDensityIntraNodeRoute[] = [
    {
      connectionName: "net1",
      traceThickness: 0.1,
      viaDiameter: 0.3,
      vias: [],
      route: [
        { x: -4, y: 0, z: 0 },
        { x: 4, y: 1.0000006, z: 0 },
      ],
    },
  ]

  const combined = combineBreakoutAndInnerRoutes({
    originalNodeWithPortPoints: node,
    breakoutOutput,
    innerRoutes,
  })

  expect(combined[0]!.route[0]).toEqual({ x: -5, y: 0, z: 0 })
  expect(combined[0]!.route[combined[0]!.route.length - 1]).toEqual({
    x: 5,
    y: 1,
    z: 0,
  })
})

test("pickExactSideInsetRect rejects negative and non-finite margins", () => {
  const node: NodeWithPortPoints = {
    capacityMeshNodeId: "cmn_1",
    center: { x: 0, y: 0 },
    width: 10,
    height: 10,
    portPoints: [{ connectionName: "net1", x: -5, y: 0, z: 0 }],
  }

  expect(pickExactSideInsetRect(node, -1)).toBeNull()
  expect(pickExactSideInsetRect(node, Number.NaN)).toBeNull()
})

test("computeMaxIterationsByNodeSizeAndConnectionCount guards negative and non-finite inputs", () => {
  const negConn = computeMaxIterationsByNodeSizeAndConnectionCount({
    planeSize: 1000,
    layers: 2,
    connectionCount: -3,
    effort: 1,
    maxIterations: 500_000,
  })
  expect(Number.isFinite(negConn.maxIterationsIters)).toBe(true)
  expect(Number.isFinite(negConn.baseSearchBudgetIters)).toBe(true)
  expect(negConn.maxIterationsIters).toBeGreaterThanOrEqual(1)

  const nanInputs = computeMaxIterationsByNodeSizeAndConnectionCount({
    planeSize: Number.NaN,
    layers: 2,
    connectionCount: 4,
    effort: Number.NaN,
    maxIterations: Number.NaN,
  })
  expect(Number.isFinite(nanInputs.maxIterationsIters)).toBe(true)
  expect(Number.isFinite(nanInputs.baseSearchBudgetIters)).toBe(true)
  expect(nanInputs.maxIterationsIters).toBeGreaterThanOrEqual(1)
})

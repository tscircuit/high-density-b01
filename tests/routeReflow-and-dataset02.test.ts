import { expect, test } from "bun:test"
import { convertDataset02SampleToNodeWithPortPoints } from "../lib/dataset02/convertDataset02SampleToNodeWithPortPoints"
import {
  normalizeRouteToTotalSegmentCount,
  runForceDirectedRouteReflow,
} from "../lib/routeReflow"
import type {
  HighDensityIntraNodeRoute,
  NodeWithPortPoints,
} from "../lib/types"

test("normalizeRouteToTotalSegmentCount preserves leading and trailing endpoint vias", () => {
  const route: HighDensityIntraNodeRoute = {
    connectionName: "conn00",
    rootConnectionName: "root00",
    traceThickness: 0.1,
    viaDiameter: 0.3,
    vias: [
      { x: -3, y: 0 },
      { x: 3, y: 0 },
    ],
    route: [
      { x: -3, y: 0, z: 0 },
      { x: -3, y: 0, z: 1 },
      { x: 0, y: 0, z: 1 },
      { x: 3, y: 0, z: 1 },
      { x: 3, y: 0, z: 0 },
    ],
  }

  const normalized = normalizeRouteToTotalSegmentCount(route, 8)

  expect(normalized.route[0]).toEqual({ x: -3, y: 0, z: 0 })
  expect(normalized.route[1]).toEqual({ x: -3, y: 0, z: 1 })
  expect(normalized.route.at(-2)).toEqual({ x: 3, y: 0, z: 1 })
  expect(normalized.route.at(-1)).toEqual({ x: 3, y: 0, z: 0 })
  expect(normalized.vias).toEqual([
    { x: -3, y: 0 },
    { x: 3, y: 0 },
  ])

  for (let i = 0; i < normalized.route.length - 1; i++) {
    const a = normalized.route[i]!
    const b = normalized.route[i + 1]!
    if (a.z !== b.z) {
      expect(a.x).toBe(b.x)
      expect(a.y).toBe(b.y)
    }
  }
})

test("runForceDirectedRouteReflow keeps leading and trailing via endpoints fixed", () => {
  const nodeWithPortPoints: NodeWithPortPoints = {
    capacityMeshNodeId: "endpoint-via-fixed",
    center: { x: 0, y: 0 },
    width: 8,
    height: 8,
    availableZ: [0, 1],
    portPoints: [
      {
        connectionName: "conn00",
        rootConnectionName: "root00",
        x: -4,
        y: 0,
        z: 1,
      },
      {
        connectionName: "conn00",
        rootConnectionName: "root00",
        x: 4,
        y: 0,
        z: 1,
      },
    ],
  }

  const routes: HighDensityIntraNodeRoute[] = [
    {
      connectionName: "conn00",
      rootConnectionName: "root00",
      traceThickness: 0.1,
      viaDiameter: 0.3,
      vias: [
        { x: -4, y: 0 },
        { x: 4, y: 0 },
      ],
      route: [
        { x: -4, y: 0, z: 1 },
        { x: -4, y: 0, z: 0 },
        { x: 0, y: 0, z: 0 },
        { x: 4, y: 0, z: 0 },
        { x: 4, y: 0, z: 1 },
      ],
    },
  ]

  const reflowed = runForceDirectedRouteReflow(nodeWithPortPoints, routes, 20)
  const out = reflowed[0]!

  expect(out.route[0]).toEqual({ x: -4, y: 0, z: 1 })
  expect(out.route[1]).toEqual({ x: -4, y: 0, z: 0 })
  expect(out.route.at(-2)).toEqual({ x: 4, y: 0, z: 0 })
  expect(out.route.at(-1)).toEqual({ x: 4, y: 0, z: 1 })
})

test("runForceDirectedRouteReflow does not treat same-layer duplicate points as vias", () => {
  const nodeWithPortPoints: NodeWithPortPoints = {
    capacityMeshNodeId: "duplicate-point-not-via",
    center: { x: 0, y: 0 },
    width: 8,
    height: 8,
    availableZ: [0, 1],
    portPoints: [
      {
        connectionName: "conn00",
        rootConnectionName: "root00",
        x: -4,
        y: 0,
        z: 0,
      },
      {
        connectionName: "conn00",
        rootConnectionName: "root00",
        x: 4,
        y: 0,
        z: 0,
      },
      {
        connectionName: "conn01",
        rootConnectionName: "root01",
        x: 0.05,
        y: -4,
        z: 1,
      },
      {
        connectionName: "conn01",
        rootConnectionName: "root01",
        x: 0.05,
        y: 4,
        z: 1,
      },
    ],
  }

  const routes: HighDensityIntraNodeRoute[] = [
    {
      connectionName: "conn00",
      rootConnectionName: "root00",
      traceThickness: 0.1,
      viaDiameter: 0.3,
      vias: [],
      route: [
        { x: -4, y: 0, z: 0 },
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 0 },
        { x: 4, y: 0, z: 0 },
      ],
    },
    {
      connectionName: "conn01",
      rootConnectionName: "root01",
      traceThickness: 0.1,
      viaDiameter: 0.3,
      vias: [],
      route: [
        { x: 0.05, y: -4, z: 1 },
        { x: 0.05, y: 0, z: 1 },
        { x: 0.05, y: 4, z: 1 },
      ],
    },
  ]

  const reflowed = runForceDirectedRouteReflow(nodeWithPortPoints, routes, 15)
  // Crossing routes on different layers with no vias should not repel each other
  expect(reflowed[0]!.route[1]).toEqual({ x: 0, y: 0, z: 0 })
  expect(reflowed[1]!.route[1]).toEqual({ x: 0.05, y: 0, z: 1 })
})

test("runForceDirectedRouteReflow keeps vias inside narrow node bounds when viaDiameter exceeds node width", () => {
  const nodeWithPortPoints: NodeWithPortPoints = {
    capacityMeshNodeId: "narrow-node-via-clamp",
    center: { x: 0, y: 0 },
    width: 0.2,
    height: 8,
    availableZ: [0, 1],
    portPoints: [
      {
        connectionName: "conn00",
        rootConnectionName: "root00",
        x: 0,
        y: -4,
        z: 0,
      },
      {
        connectionName: "conn00",
        rootConnectionName: "root00",
        x: 0,
        y: 4,
        z: 1,
      },
    ],
  }

  const routes: HighDensityIntraNodeRoute[] = [
    {
      connectionName: "conn00",
      rootConnectionName: "root00",
      traceThickness: 0.1,
      viaDiameter: 0.4,
      vias: [{ x: 0.05, y: 0 }],
      route: [
        { x: 0, y: -4, z: 0 },
        { x: 0.05, y: 0, z: 0 },
        { x: 0.05, y: 0, z: 1 },
        { x: 0, y: 4, z: 1 },
      ],
    },
  ]

  const reflowed = runForceDirectedRouteReflow(nodeWithPortPoints, routes, 10)
  for (const point of reflowed[0]!.route) {
    expect(point.x).toBeGreaterThanOrEqual(-0.1)
    expect(point.x).toBeLessThanOrEqual(0.1)
    expect(point.y).toBeGreaterThanOrEqual(-4)
    expect(point.y).toBeLessThanOrEqual(4)
  }
})

test("convertDataset02SampleToNodeWithPortPoints returns finite bounds for empty connections", () => {
  const emptyWithRegions = convertDataset02SampleToNodeWithPortPoints(
    {
      config: {
        seed: 1,
        rows: 2,
        cols: 2,
        orientation: "horizontal",
        numCrossings: 0,
      },
      connections: [],
      connectionRegions: [
        {
          regionId: "r1",
          d: {
            bounds: { minX: 0, maxX: 2, minY: 0, maxY: 2 },
            center: { x: 1, y: 1 },
          },
        },
        {
          regionId: "r2",
          d: {
            bounds: { minX: 4, maxX: 6, minY: 2, maxY: 4 },
            center: { x: 5, y: 3 },
          },
        },
      ],
    },
    { borderPaddingMm: 0.5 },
  )

  expect(Number.isFinite(emptyWithRegions.width)).toBe(true)
  expect(Number.isFinite(emptyWithRegions.height)).toBe(true)
  expect(emptyWithRegions.width).toBe(5)
  expect(emptyWithRegions.height).toBe(3)
  expect(emptyWithRegions.center).toEqual({ x: 3, y: 2 })

  const completelyEmpty = convertDataset02SampleToNodeWithPortPoints(
    {
      config: {
        seed: 2,
        rows: 0,
        cols: 0,
        orientation: "vertical",
        numCrossings: 0,
      },
      connections: [],
      connectionRegions: [],
    },
    { borderPaddingMm: 1 },
  )

  expect(completelyEmpty.width).toBe(2)
  expect(completelyEmpty.height).toBe(2)
  expect(completelyEmpty.center).toEqual({ x: 0, y: 0 })
})

import { expect, test } from "bun:test"
import { defaultB01Params, HighDensitySolverB01 } from "../lib"

test("B01 avoids phantom segments between linked pads without portPointId and connects lone unlinked taps", () => {
  const obstacleSolver = new HighDensitySolverB01({
    ...defaultB01Params,
    nodeWithPortPoints: {
      capacityMeshNodeId: "b01-fixed-pads-obstacle",
      center: { x: 0, y: 0 },
      width: 4,
      height: 4,
      availableZ: [0],
      portPoints: [
        {
          connectionName: "shared_net",
          rootConnectionName: "net1",
          x: -1.5,
          y: -1.5,
          z: 0,
          nextPortPointId: "portal-left",
        },
        {
          portPointId: "portal-left",
          connectionName: "shared_net",
          rootConnectionName: "net1",
          x: -1.5,
          y: 1.5,
          z: 0,
        },
        {
          connectionName: "shared_net",
          rootConnectionName: "net1",
          x: 1.5,
          y: -1.5,
          z: 0,
          nextPortPointId: "portal-right",
        },
        {
          portPointId: "portal-right",
          connectionName: "shared_net",
          rootConnectionName: "net1",
          x: 1.5,
          y: 1.5,
          z: 0,
        },
      ],
    },
    obstacles: [
      {
        type: "rect",
        connectionName: "foreign_wall",
        center: { x: 0, y: 0 },
        width: 0.6,
        height: 4.2,
        zLayers: [0],
      },
    ],
  })

  obstacleSolver.solve()
  expect(obstacleSolver.solved).toBe(true)
  expect(obstacleSolver.getOutput()).toHaveLength(2)

  const tapSolver = new HighDensitySolverB01({
    ...defaultB01Params,
    nodeWithPortPoints: {
      capacityMeshNodeId: "b01-mixed-tap",
      center: { x: 0, y: 0 },
      width: 4,
      height: 4,
      availableZ: [0, 1],
      portPoints: [
        {
          portPointId: "p1",
          connectionName: "net1",
          x: -1.5,
          y: -1.5,
          z: 0,
          nextPortPointId: "p2",
        },
        {
          portPointId: "p2",
          connectionName: "net1",
          x: 0,
          y: 1.5,
          z: 0,
          prevPortPointId: "p1",
        },
        { portPointId: "p3", connectionName: "net1", x: 1.5, y: -1.5, z: 0 },
      ],
    },
    obstacles: [],
  })

  tapSolver.solve()
  expect(tapSolver.solved).toBe(true)
  expect(tapSolver.getOutput()).toHaveLength(2)
})

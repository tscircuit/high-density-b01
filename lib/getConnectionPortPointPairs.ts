import { getUnlinkedPortPoints } from "./getUnlinkedPortPoints"
import type { PortPoint } from "./types"

type PortPointPair = [PortPoint, PortPoint]

const getPairKey = (a: PortPoint, b: PortPoint) => {
  const aKey = a.portPointId ?? `${a.connectionName}:${a.x}:${a.y}:${a.z}`
  const bKey = b.portPointId ?? `${b.connectionName}:${b.x}:${b.y}:${b.z}`
  return aKey < bKey ? `${aKey}|${bKey}` : `${bKey}|${aKey}`
}

const createPortPointsByIdMap = (
  portPoints: PortPoint[],
): Map<string, PortPoint> => {
  const portPointsById = new Map<string, PortPoint>()

  for (const portPoint of portPoints) {
    if (!portPoint.portPointId) continue
    portPointsById.set(portPoint.portPointId, portPoint)
  }

  return portPointsById
}

const appendPairIfUnique = (
  pair: PortPointPair,
  seenPairKeys: Set<string>,
  pairs: PortPointPair[],
) => {
  const [startPortPoint, endPortPoint] = pair
  if (startPortPoint === endPortPoint) return

  const pairKey = getPairKey(startPortPoint, endPortPoint)
  if (seenPairKeys.has(pairKey)) return

  seenPairKeys.add(pairKey)
  pairs.push(pair)
}

const appendAdjacentPairs = (
  portPoints: PortPoint[],
  seenPairKeys: Set<string>,
  pairs: PortPointPair[],
) => {
  for (let i = 0; i < portPoints.length - 1; i++) {
    appendPairIfUnique(
      [portPoints[i]!, portPoints[i + 1]!],
      seenPairKeys,
      pairs,
    )
  }
}

/**
 * Builds the routeable point-to-point segments for a single connection.
 *
 * @param portPoints - Port points that belong to one connection, in their source order.
 * @returns A de-duplicated list of port-point pairs that should be routed.
 *
 * @remarks
 * Linked chains using `prevPortPointId` and `nextPortPointId` are preferred when present.
 * If no links are present, or some points are unlinked, the function falls back to adjacent
 * source order so older fixtures keep working.
 *
 * @caution
 * This function assumes every item in `portPoints` already belongs to the same connection.
 */
export const getConnectionPortPointPairs = (
  portPoints: PortPoint[],
): PortPointPair[] => {
  const pairs: PortPointPair[] = []
  const seenPairKeys = new Set<string>()
  const portPointsById = createPortPointsByIdMap(portPoints)

  for (const portPoint of portPoints) {
    if (portPoint.prevPortPointId) {
      const prev = portPointsById.get(portPoint.prevPortPointId)
      if (prev && prev.connectionName === portPoint.connectionName) {
        appendPairIfUnique([prev, portPoint], seenPairKeys, pairs)
      }
    }
    if (portPoint.nextPortPointId) {
      const next = portPointsById.get(portPoint.nextPortPointId)
      if (next && next.connectionName === portPoint.connectionName) {
        appendPairIfUnique([portPoint, next], seenPairKeys, pairs)
      }
    }
  }

  if (pairs.length === 0) {
    appendAdjacentPairs(portPoints, seenPairKeys, pairs)
    return pairs
  }

  const unlinkedPortPoints = getUnlinkedPortPoints(portPoints, pairs)
  if (unlinkedPortPoints.length === 1) {
    const [lonePortPoint] = unlinkedPortPoints
    if (lonePortPoint) {
      const index = portPoints.indexOf(lonePortPoint)
      const prevNeighbor = index > 0 ? portPoints[index - 1] : undefined
      const nextNeighbor =
        index >= 0 && index + 1 < portPoints.length
          ? portPoints[index + 1]
          : undefined
      if (prevNeighbor) {
        appendPairIfUnique([prevNeighbor, lonePortPoint], seenPairKeys, pairs)
      } else if (nextNeighbor) {
        appendPairIfUnique([lonePortPoint, nextNeighbor], seenPairKeys, pairs)
      }
    }
    return pairs
  }

  appendAdjacentPairs(unlinkedPortPoints, seenPairKeys, pairs)

  return pairs
}

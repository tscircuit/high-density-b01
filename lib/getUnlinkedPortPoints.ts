import type { PortPoint } from "./types"

export const getUnlinkedPortPoints = (
  portPoints: PortPoint[],
  pairs: Array<[PortPoint, PortPoint]>,
): PortPoint[] => {
  const linkedPortPoints = new Set<PortPoint>()
  const linkedPortPointIds = new Set<string>()

  for (const [startPortPoint, endPortPoint] of pairs) {
    linkedPortPoints.add(startPortPoint)
    linkedPortPoints.add(endPortPoint)
    if (startPortPoint.portPointId) {
      linkedPortPointIds.add(startPortPoint.portPointId)
    }
    if (endPortPoint.portPointId) {
      linkedPortPointIds.add(endPortPoint.portPointId)
    }
  }

  return portPoints.filter(
    (portPoint) =>
      !linkedPortPoints.has(portPoint) &&
      (!portPoint.portPointId ||
        !linkedPortPointIds.has(portPoint.portPointId)),
  )
}

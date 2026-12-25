import Metro from './Metro'
import WeightedGraph from '../graphs/WeightedGraph'
import GraphClass from '../graphs/GraphClass'
import Station from './Station'
import Line from './Line'

type Walk = { distance: number; walkingMinutes: number }
type LongTransfer = Walk & { station: number; lines: string[] }
type Transfer = { fromLine: string; toLine: string; walk?: Walk }
type Step = {
  station: Station
  segment: { line: string; from: Station; to: Station } | null
  transfer: Transfer | null
  walk: (Walk & { to: Station }) | null
}

export default class MetroMadrid extends Metro {
  public distancesGraph: WeightedGraph
  private walks = new Map<string, Walk>()
  private lineDistances = new Map<string, number>()
  private longTransfers: LongTransfer[]

  /* eslint-disable @typescript-eslint/no-explicit-any */
  constructor(
    distances: Array<any>,
    stations: Array<Station>,
    lines: Array<Line>,
    longTransfers: LongTransfer[] = [],
  ) {
    super(stations, lines)
    this.longTransfers = longTransfers
    const n = stations.length
    this.distancesGraph = new WeightedGraph(GraphClass.UNDIRECTED, n)
    distances.forEach((distance: any) => {
      this.distancesGraph.connect(distance.source, distance.destination, distance.distance)
      if (distance.line !== undefined) {
        this.lineDistances.set(
          `${this.edgeKey(distance.source, distance.destination)}:${distance.line}`,
          distance.distance,
        )
      }
      if (distance.walkingMinutes !== undefined) {
        this.walks.set(this.edgeKey(distance.source, distance.destination), {
          distance: distance.distance,
          walkingMinutes: distance.walkingMinutes,
        })
      }
    })
  }

  public getShortestPath(
    source: Station,
    destination: Station,
  ): {
    path: Step[]
    distance: number
    duration: number
  } {
    if (source.getId() === destination.getId()) {
      return {
        path: [{ station: source, segment: null, transfer: null, walk: null }],
        distance: 0,
        duration: 0,
      }
    }

    const [stationIds, distance] = this.distancesGraph.shortestPath(
      source.getId(),
      destination.getId(),
    )
    const path: Step[] = []

    let currentLine: string | null = null
    let railDistance = 0
    let walkingMinutes = 0
    let transferDistance = 0

    for (let i = 0; i < stationIds.length; i++) {
      const currentStation = this.getStationById(stationIds[i])
      let transferInfo: Transfer | null = null

      if (i < stationIds.length - 1) {
        const nextStation = this.getStationById(stationIds[i + 1])
        const walk = this.walks.get(this.edgeKey(currentStation.getId(), nextStation.getId()))
        if (walk) {
          walkingMinutes += walk.walkingMinutes
          path.push({
            station: currentStation,
            segment: currentLine
              ? { line: currentLine, from: currentStation, to: currentStation }
              : null,
            transfer: null,
            walk: { ...walk, to: nextStation },
          })
          currentLine = null
          continue
        }
        const commonLines = this.findCommonLines(currentStation, nextStation)
        if (commonLines.length === 0) {
          throw new Error(
            `No line connects stations ${currentStation.getName()} and ${nextStation.getName()}`,
          )
        }

        let line: string
        if (currentLine && commonLines.includes(currentLine)) {
          line = currentLine
        } else {
          let candidates = commonLines
          for (let j = i + 1; j < stationIds.length - 1; j++) {
            if (this.walks.has(this.edgeKey(stationIds[j], stationIds[j + 1]))) break
            const followingLines = this.findCommonLines(
              this.getStationById(stationIds[j]),
              this.getStationById(stationIds[j + 1]),
            )
            const continuing = candidates.filter((candidate) => followingLines.includes(candidate))
            if (continuing.length === 0) break
            candidates = continuing
          }
          line = candidates[0]!
        }

        if (currentLine && currentLine !== line) {
          transferInfo = { fromLine: currentLine, toLine: line }
          const longTransfer = this.longTransfers.find(
            (transfer) =>
              transfer.station === currentStation.getId() &&
              transfer.lines.includes(currentLine!) &&
              transfer.lines.includes(line),
          )
          if (longTransfer) {
            const walk = {
              distance: longTransfer.distance,
              walkingMinutes: longTransfer.walkingMinutes,
            }
            transferInfo.walk = walk
            transferDistance += walk.distance
            walkingMinutes += walk.walkingMinutes
          }
        }

        currentLine = line
        railDistance +=
          this.lineDistances.get(`${this.edgeKey(currentStation.getId(), nextStation.getId())}:${line}`) ??
          this.distancesGraph.getWeight(currentStation.getId(), nextStation.getId())

        path.push({
          station: currentStation,
          segment: { line, from: currentStation, to: nextStation },
          transfer: transferInfo,
          walk: null,
        })
      } else {
        path.push({
          station: currentStation,
          segment: currentLine
            ? { line: currentLine, from: currentStation, to: currentStation }
            : null,
          transfer: null,
          walk: null,
        })
      }
    }

    return {
      path,
      distance: distance + transferDistance,
      duration: Math.ceil(railDistance / 500 + walkingMinutes),
    }
  }

  private edgeKey(source: number, destination: number): string {
    return [source, destination].sort((a, b) => a - b).join(':')
  }

  private findCommonLines(station1: Station, station2: Station): Array<string> {
    const lines1 = station1.getLines()
    const lines2 = station2.getLines()
    return lines1.filter((line) => lines2.includes(line))
  }
}

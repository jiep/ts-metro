import Station from '@/lib/model/Station'
import MetroMadrid from '@/lib/model/MetroMadrid'

import { describe, it, expect, beforeAll } from 'vitest'

import data from '../../public/data/stations.json'
import distances from '../../public/data/distances.json'
import linesData from '../../public/data/lines.json'
import longTransfers from '../../public/data/long-transfers.json'
import Line from '@/lib/model/Line'

describe('Metro Madrid', () => {
  const stations = data.map(x => new Station(x.id, x.name, x.lines))
  const lines = linesData.map(x => new Line(x.name, x.bgColor, x.textColor, x.borderColor))
  const metro: MetroMadrid = new MetroMadrid(distances, stations, lines, longTransfers)

  describe('Contructor', () => {
    it('should create the Madrid metro with 276 stations', () => {
      expect(metro.getStations().length).to.equal(276)
    })

    it('should create the metro with the specific stations', () => {
      expect(metro.getStations()).to.eql(stations)
    })

    it('should create the metro with the specific lines', () => {
      expect(metro.getLinesNumber()).to.equal(16)
    })
  })

  describe('Find the station by id', () => {
    it('should return the the station given the id', () => {
      const s1: Station = metro.getStationById(1)
      const station = new Station(1, 'Acacias', ['5'])
      expect(s1).to.eql(station)
    })
  })

  describe('Shortest path', () => {
    /* eslint-disable @typescript-eslint/no-explicit-any */
    let stationsAndDistance: any
    beforeAll(() => {
      const station1: Station = metro.getStationById(1)
      const station2: Station = metro.getStationById(2)
      stationsAndDistance = metro.getShortestPath(station1, station2)
    })

    it('should return the shortest path between two given stations', () => {
      const expected = [1, 94, 148, 246, 110, 254, 10, 111, 175, 72, 194, 159, 52, 2]
      const {path, distance} = stationsAndDistance
      const stations = path.map((x: Station) => x.station.getId())
      expect(stations).to.deep.equal(expected)
      expect(distance).to.equal(16920)
    })

    it.each([
      [1, 94, 250, 4],
      [94, 1, 250, 4],
      [172, 199, 300, 5],
      [199, 172, 300, 5],
    ])('includes the walking connection from %i to %i', (from, to, distance, duration) => {
      const route = metro.getShortestPath(metro.getStationById(from), metro.getStationById(to))
      expect(route.distance).to.equal(distance)
      expect(route.duration).to.equal(duration)
      expect(route.path[0].walk).to.deep.equal({
        to: metro.getStationById(to),
        distance,
        walkingMinutes: duration,
      })
      expect(route.path[1].segment).to.equal(null)
    })

    it('keeps the walking leg separate from the lines before and after it', () => {
      const route = metro.getShortestPath(metro.getStationById(196), metro.getStationById(148))
      expect(route.path.map(step => step.station.getId())).to.deep.equal([196, 1, 94, 148])
      expect(route.path[1].walk?.to.getId()).to.equal(94)
      expect(route.path[2].segment?.line).to.equal('3')
      expect(route.path[2].transfer).to.equal(null)
      expect(route.distance).to.equal(1081)
      expect(route.duration).to.equal(6)
    })

    it.each([
      [168, 199],
      [199, 168],
    ])('uses the line 3 distance between Moncloa and Argüelles from %i to %i', (from, to) => {
      const route = metro.getShortestPath(metro.getStationById(from), metro.getStationById(to))
      expect(route.path.slice(0, -1).map(step => step.segment?.line)).to.deep.equal(['3', '3', '3'])
      expect(route.duration).to.equal(4)
    })

    it.each([
      ['1', 0, 1, 2],
      ['1', 1, 0, 2],
      ['2', 0, 1, 1],
      ['2', 1, 0, 1],
    ])('uses line %s distance in both directions', (line, from, to, duration) => {
      const fixtureStations = [new Station(0, 'A', [line]), new Station(1, 'B', [line])]
      const fixture = new MetroMadrid([
        { source: 0, destination: 1, distance: 501, line: '1' },
        { source: 1, destination: 0, distance: 499, line: '2' },
      ], fixtureStations, [])
      const route = fixture.getShortestPath(fixtureStations[from]!, fixtureStations[to]!)
      expect(route.distance).to.equal(499)
      expect(route.duration).to.equal(duration)
    })

    it.each([
      [228, 207, 176, 300, 5],
      [207, 228, 176, 300, 5],
      [151, 263, 86, 250, 4],
    ])('accounts for a long platform transfer from %i to %i', (from, to, station, walkDistance, walkMinutes) => {
      const route = metro.getShortestPath(metro.getStationById(from), metro.getStationById(to))
      const transfer = route.path.find(step => step.station.getId() === station)?.transfer
      expect(transfer?.walk).to.deep.equal({ distance: walkDistance, walkingMinutes: walkMinutes })
      const [ids, railDistance] = metro.distancesGraph.shortestPath(from, to)
      expect(ids).to.include(station)
      expect(route.distance).to.equal(railDistance + walkDistance)
      expect(route.duration).to.equal(Math.ceil(railDistance / 500 + walkMinutes))
    })

    it.each([
      [151, 156, 300, 5],
      [176, 156, 350, 6],
    ])('accounts for transfers to line 6 at Diego de León', (from, to, walkDistance, walkMinutes) => {
      const fixture = new MetroMadrid([
        { source: from, destination: 86, distance: 100 },
        { source: 86, destination: to, distance: 100 },
      ], stations, lines, longTransfers)
      const route = fixture.getShortestPath(fixture.getStationById(from), fixture.getStationById(to))
      expect(route.path[1].transfer?.walk).to.deep.equal({
        distance: walkDistance,
        walkingMinutes: walkMinutes,
      })
      expect(route.distance).to.equal(200 + walkDistance)
      expect(route.duration).to.equal(walkMinutes + 1)
    })

    it('does not charge a long transfer when remaining on the same line', () => {
      const route = metro.getShortestPath(metro.getStationById(228), metro.getStationById(86))
      expect(route.path.find(step => step.station.getId() === 176)?.transfer).to.equal(null)
      expect(route.distance).to.equal(1297)
      expect(route.duration).to.equal(3)
    })

    it.each([
      [29, 156, [29, 86, 156]],
      [156, 29, [156, 86, 29]],
    ])('stays on line 6 from %i to %i', (from, to, expected) => {
      const route = metro.getShortestPath(metro.getStationById(from), metro.getStationById(to))
      expect(route.path.map(step => step.station.getId())).to.deep.equal(expected)
      expect(route.path.slice(0, -1).map(step => step.segment?.line)).to.deep.equal(['6', '6'])
      expect(route.path.every(step => step.transfer === null)).to.equal(true)
      expect(route.distance).to.equal(1318)
      expect(route.duration).to.equal(3)
    })

    it.each([
      [209, 156, [209, 29, 86, 156], ['4', '6', '6'], '4', '6'],
      [156, 209, [156, 86, 29, 209], ['6', '6', '4'], '6', '4'],
    ])('avoids the long transfer at Diego de León from %i to %i', (from, to, expected, routeLines, fromLine, toLine) => {
      const route = metro.getShortestPath(metro.getStationById(from), metro.getStationById(to))
      expect(route.path.map(step => step.station.getId())).to.deep.equal(expected)
      expect(route.path.slice(0, -1).map(step => step.segment?.line)).to.deep.equal(routeLines)
      expect(route.path.find(step => step.station.getId() === 29)?.transfer).to.deep.equal({ fromLine, toLine })
      expect(route.path.find(step => step.station.getId() === 86)?.transfer).to.equal(null)
      expect(route.distance).to.equal(2245)
      expect(route.duration).to.equal(5)
    })

    it('looks ahead when choosing a line after a transfer', () => {
      const fixtureStations = [
        new Station(0, 'A', ['1']),
        new Station(1, 'B', ['1', '4', '6']),
        new Station(2, 'C', ['4', '6']),
        new Station(3, 'D', ['6']),
      ]
      const fixture = new MetroMadrid([
        { source: 0, destination: 1, distance: 100 },
        { source: 1, destination: 2, distance: 100 },
        { source: 2, destination: 3, distance: 100 },
      ], fixtureStations, [])
      const route = fixture.getShortestPath(fixtureStations[0]!, fixtureStations[3]!)
      expect(route.path.slice(0, -1).map(step => step.segment?.line)).to.deep.equal(['1', '6', '6'])
      expect(route.path[1].transfer).to.deep.equal({ fromLine: '1', toLine: '6' })
      expect(route.path[2].transfer).to.equal(null)
    })

    it('minimizes the total walking cost across multiple transfers', () => {
      const fixtureStations = [
        new Station(0, 'A', ['1']),
        new Station(1, 'B', ['1', '4', '6']),
        new Station(2, 'C', ['4', '6']),
        new Station(3, 'D', ['4', '6', '9']),
        new Station(4, 'E', ['9']),
      ]
      const fixture = new MetroMadrid([
        { source: 0, destination: 1, distance: 100 },
        { source: 1, destination: 2, distance: 100 },
        { source: 2, destination: 3, distance: 100 },
        { source: 3, destination: 4, distance: 100 },
      ], fixtureStations, [], [
        { station: 1, lines: ['1', '4'], distance: 100, walkingMinutes: 1 },
        { station: 1, lines: ['1', '6'], distance: 300, walkingMinutes: 3 },
        { station: 3, lines: ['4', '9'], distance: 500, walkingMinutes: 5 },
        { station: 3, lines: ['6', '9'], distance: 100, walkingMinutes: 1 },
      ])
      for (const [from, to, expected] of [
        [0, 4, ['1', '6', '6', '9']],
        [4, 0, ['9', '6', '6', '1']],
      ] as const) {
        const route = fixture.getShortestPath(fixtureStations[from]!, fixtureStations[to]!)
        expect(route.path.slice(0, -1).map(step => step.segment?.line)).to.deep.equal(expected)
        expect(route.distance).to.equal(800)
        expect(route.duration).to.equal(5)
      }
    })

    it('does not look across a walking connection when choosing a line', () => {
      const fixtureStations = [
        new Station(0, 'A', ['4', '6']),
        new Station(1, 'B', ['4', '6']),
        new Station(2, 'C', ['6']),
        new Station(3, 'D', ['6']),
      ]
      const fixture = new MetroMadrid([
        { source: 0, destination: 1, distance: 100 },
        { source: 1, destination: 2, distance: 100, walkingMinutes: 2 },
        { source: 2, destination: 3, distance: 100 },
      ], fixtureStations, [])
      const route = fixture.getShortestPath(fixtureStations[0]!, fixtureStations[3]!)
      expect(route.path[0].segment?.line).to.equal('4')
      expect(route.path[1].walk?.to.getId()).to.equal(2)
      expect(route.path[2].segment?.line).to.equal('6')
      expect(route.path[2].transfer).to.equal(null)
    })
  })
})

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
  })
})

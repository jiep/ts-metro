import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import StationList from '@/components/StationList.vue'
import Station from '@/lib/model/Station'

describe('Walking transfer display', () => {
  const acacias = new Station(1, 'Acacias', ['5'])
  const embajadores = new Station(94, 'Embajadores', ['3'])
  const lines = new Map([
    ['5', { bgColor: 'green', textColor: 'white', borderColor: 'green' }],
    ['9', { bgColor: 'purple', textColor: 'white', borderColor: 'purple' }],
  ])

  it('displays a walking-only route without requiring a line badge', () => {
    const wrapper = mount(StationList, {
      props: {
        lines,
        stations: [
          { station: acacias, segment: null, transfer: null, walk: { to: embajadores, distance: 250, walkingMinutes: 4 } },
          { station: embajadores, segment: null, transfer: null, walk: null },
        ],
      },
    })
    expect(wrapper.text()).toContain('A pie hasta Embajadores: 250 m, aprox. 4 min')
  })

  it('displays a long walk between platforms', () => {
    const wrapper = mount(StationList, {
      props: {
        lines,
        stations: [{
          station: new Station(176, 'Núñez de Balboa', ['5', '9']),
          segment: { line: '9' },
          transfer: { fromLine: '5', toLine: '9', walk: { distance: 300, walkingMinutes: 5 } },
          walk: null,
        }],
      },
    })
    expect(wrapper.text()).toContain('Transbordo a pie: 300 m, aprox. 5 min')
  })
})

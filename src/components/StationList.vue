<template lang="pug">
.flex.flex-col.text-center.items-center(v-for="(station, i) in stations")
    StationItem(
      :transfer="station.transfer" 
      :station="station.station" 
      :lines="lines" 
      :is-last="stations.length - 1 === i" 
      :currentLine="station.segment?.line")
    .border-l-2.border-dotted.border-gray-500.py-2.px-4.text-sm.text-gray-700(v-if="station.walk")
      | 🚶 A pie hasta {{ station.walk.to.getName() }}: {{ station.walk.distance }} m, aprox. {{ station.walk.walkingMinutes }} min
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import StationItem from '@/components/StationItem.vue'

export default defineComponent({
  name: 'StationList',
  components: {
    StationItem,
  },
  props: ['stations', 'lines'],
})
</script>

<script setup lang="ts">
import type { Status } from '~/domain/tickets'
defineProps<{ status: Status }>()
const colors = {
  New: 'neutral',
  'In progress': 'info',
  Pending: 'neutral',
  Resolved: 'success',
} as const
</script>
<template>
  <UBadge :color="colors[status]" variant="soft">{{ status }}</UBadge>
</template>

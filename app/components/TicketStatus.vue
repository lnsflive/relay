<script setup lang="ts">
import type { Status } from '~/domain/tickets'
defineProps<{ status: Status }>()
const colors = {
  New: 'info',
  'In progress': 'warning',
  Pending: 'secondary',
  Resolved: 'success',
} as const
</script>
<template>
  <UBadge :color="colors[status]" variant="subtle">{{ status }}</UBadge>
</template>

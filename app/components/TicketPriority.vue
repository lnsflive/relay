<script setup lang="ts">
import type { Priority } from '~/domain/tickets'
defineProps<{ priority: Priority }>()
const colors = {
  Critical: 'error',
  High: 'warning',
  Medium: 'warning',
  Low: 'info',
} as const satisfies Record<Priority, string>
</script>
<template>
  <UBadge
    :color="colors[priority]"
    variant="soft"
    :class="priority === 'Medium' ? 'bg-amber-100 text-amber-800' : undefined"
    >{{ priority }}</UBadge
  >
</template>

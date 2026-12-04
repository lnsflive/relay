<script setup lang="ts">
import type { Catalog, Person, Asset, Service } from '~/domain/catalog'
import { personSchema, assetSchema, serviceSchema } from '~/domain/catalog'
import type { CatalogChange } from '~/domain/catalogChanges'

export type RecordDraft =
  | { kind: 'person'; record: Person; isNew: boolean; revision: string }
  | { kind: 'asset'; record: Asset; isNew: boolean; revision: string }
  | { kind: 'service'; record: Service; isNew: boolean; revision: string }
const props = defineProps<{ draft: RecordDraft; catalog: Catalog; busy: boolean; error: string }>()
const emit = defineEmits<{
  close: []
  save: [change: CatalogChange, revision: string]
  remove: [draft: RecordDraft]
}>()
function copyDraft(value: RecordDraft): RecordDraft {
  if (value.kind === 'person') return { ...value, record: { ...value.record } }
  if (value.kind === 'asset') return { ...value, record: { ...value.record } }
  return { ...value, record: { ...value.record, dependsOn: [...value.record.dependsOn] } }
}
const draft = reactive(copyDraft(props.draft))
const schema = computed(() =>
  draft.kind === 'person' ? personSchema : draft.kind === 'asset' ? assetSchema : serviceSchema,
)
const title = computed(() => `${draft.isNew ? 'Create' : 'Edit'} ${draft.kind}`)
const personNames = computed(() => props.catalog.people.map((person) => person.name))
const serviceItems = computed(() =>
  props.catalog.services
    .filter((service) => service.id !== draft.record.id)
    .map((service) => ({ label: service.name, value: service.id })),
)
function submit() {
  if (draft.kind === 'person')
    emit('save', { kind: 'save-person', record: personSchema.parse(draft.record) }, draft.revision)
  else if (draft.kind === 'asset')
    emit('save', { kind: 'save-asset', record: assetSchema.parse(draft.record) }, draft.revision)
  else
    emit(
      'save',
      { kind: 'save-service', record: serviceSchema.parse(draft.record) },
      draft.revision,
    )
}
</script>
<template>
  <USlideover
    :open="true"
    :title="title"
    description="Manage a fictional record in your browser workspace."
    :dismissible="!busy"
    :transition="false"
    :ui="{ content: 'ticket-panel' }"
    @update:open="!$event && emit('close')"
  >
    <template #content>
      <header class="editor-header">
        <h2>{{ title }}</h2>
        <UButton
          color="neutral"
          variant="ghost"
          icon="i-lucide-x"
          aria-label="Close record"
          :disabled="busy"
          @click="emit('close')"
        />
      </header>
      <UForm :schema="schema" :state="draft.record" class="editor-form" @submit="submit">
        <div class="editor-scroll space-y-5">
          <UAlert v-if="error" color="error" variant="subtle" :description="error" />
          <UFormField label="Name" name="name" required
            ><UInput
              v-model="draft.record.name"
              aria-label="Name"
              class="w-full"
              maxlength="80"
              autofocus
          /></UFormField>
          <template v-if="draft.kind === 'person'">
            <UFormField label="Role" name="role" required
              ><UInput v-model="draft.record.role" aria-label="Role" class="w-full" maxlength="80"
            /></UFormField>
            <UFormField label="Team" name="team" required
              ><UInput v-model="draft.record.team" aria-label="Team" class="w-full" maxlength="80"
            /></UFormField>
            <UFormField label="Person type" name="type"
              ><USelect
                v-model="draft.record.type"
                :items="['Agent', 'Requester']"
                aria-label="Person type"
                class="w-full"
            /></UFormField>
            <p class="text-sm text-muted">
              Agents can own tickets and appear in the person menu. Everyone can submit requests and
              care for assets.
            </p>
          </template>
          <template v-else-if="draft.kind === 'asset'">
            <UFormField label="Asset tag" name="tag" required
              ><UInput
                v-model="draft.record.tag"
                aria-label="Asset tag"
                class="w-full"
                maxlength="80"
            /></UFormField>
            <UFormField label="Asset type" name="type" required
              ><UInput
                v-model="draft.record.type"
                aria-label="Asset type"
                class="w-full"
                maxlength="80"
                placeholder="Workstation, application, printer…"
            /></UFormField>
            <UFormField label="Custodian" name="owner" required
              ><USelectMenu
                v-model="draft.record.owner"
                :items="personNames"
                :search-input="false"
                aria-label="Custodian"
                class="w-full"
            /></UFormField>
            <UFormField label="Location" name="location" required
              ><UInput
                v-model="draft.record.location"
                aria-label="Location"
                class="w-full"
                maxlength="80"
            /></UFormField>
            <UFormField label="Supported service" name="serviceId" required
              ><USelect
                v-model="draft.record.serviceId"
                :items="serviceItems"
                aria-label="Supported service"
                class="w-full"
            /></UFormField>
            <UFormField label="Lifecycle" name="lifecycle"
              ><USelect
                v-model="draft.record.lifecycle"
                :items="['In service', 'Available', 'Retired']"
                aria-label="Lifecycle"
                class="w-full"
            /></UFormField>
          </template>
          <template v-else>
            <UFormField label="Description" name="description" required
              ><UTextarea
                v-model="draft.record.description"
                aria-label="Description"
                class="w-full"
                :rows="4"
                maxlength="2000"
            /></UFormField>
            <UFormField label="Service owner" name="owner" required
              ><USelectMenu
                v-model="draft.record.owner"
                :items="personNames"
                :search-input="false"
                aria-label="Service owner"
                class="w-full"
            /></UFormField>
            <UFormField label="Owning team" name="team" required
              ><UInput
                v-model="draft.record.team"
                aria-label="Owning team"
                class="w-full"
                maxlength="80"
            /></UFormField>
            <UFormField label="Depends on" name="dependsOn"
              ><USelectMenu
                v-model="draft.record.dependsOn"
                :items="serviceItems"
                value-key="value"
                multiple
                :search-input="false"
                aria-label="Depends on"
                placeholder="No upstream dependencies"
                class="w-full"
            /></UFormField>
          </template>
        </div>
        <footer class="editor-footer">
          <UButton
            v-if="!draft.isNew"
            type="button"
            color="error"
            variant="ghost"
            :disabled="busy"
            @click="emit('remove', props.draft)"
            >Delete</UButton
          >
          <div class="editor-actions">
            <UButton
              type="button"
              color="neutral"
              variant="ghost"
              :disabled="busy"
              @click="emit('close')"
              >Cancel</UButton
            ><UButton type="submit" :loading="busy">{{
              draft.isNew ? `Create ${draft.kind}` : 'Save changes'
            }}</UButton>
          </div>
        </footer>
      </UForm>
    </template>
  </USlideover>
</template>

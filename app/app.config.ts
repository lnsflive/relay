export default defineAppConfig({
  ui: {
    colors: { primary: 'emerald', neutral: 'slate', warning: 'orange' },
    badge: {
      compoundVariants: [
        {
          color: 'neutral',
          variant: 'soft',
          class: 'bg-(--ui-color-neutral-100) text-(--ui-color-neutral-800)',
        },
        {
          color: 'info',
          variant: 'soft',
          class: 'bg-(--ui-color-info-100) text-(--ui-color-info-800)',
        },
        {
          color: 'success',
          variant: 'soft',
          class: 'bg-(--ui-color-success-100) text-(--ui-color-success-800)',
        },
        {
          color: 'warning',
          variant: 'soft',
          class: 'bg-(--ui-color-warning-100) text-(--ui-color-warning-800)',
        },
        {
          color: 'error',
          variant: 'soft',
          class: 'bg-(--ui-color-error-100) text-(--ui-color-error-800)',
        },
      ],
    },
    toaster: { slots: { viewport: 'z-40' } },
    slideover: { slots: { overlay: 'z-50', content: 'z-50' } },
    modal: { slots: { overlay: 'z-[70]', content: 'z-[70]' } },
    select: { slots: { content: 'z-[80]' } },
    selectMenu: { slots: { content: 'z-[80]' } },
    dropdownMenu: { slots: { content: 'z-[80]' } },
  },
})

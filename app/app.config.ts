export default defineAppConfig({
  ui: {
    colors: { primary: 'emerald', neutral: 'slate', warning: 'orange' },
    toaster: { slots: { viewport: 'z-40' } },
    slideover: { slots: { overlay: 'z-50', content: 'z-50' } },
    modal: { slots: { overlay: 'z-[70]', content: 'z-[70]' } },
    select: { slots: { content: 'z-[80]' } },
    selectMenu: { slots: { content: 'z-[80]' } },
    dropdownMenu: { slots: { content: 'z-[80]' } },
  },
})

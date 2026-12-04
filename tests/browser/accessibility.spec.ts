import { test, expect } from '@playwright/test'

test('status, priority, and count badges meet AA contrast against their rendered backgrounds', async ({
  page,
}) => {
  for (const path of ['/tickets', '/board', '/dashboard', '/infrastructure?inventory=services']) {
    await page.goto(path)
    const badges = page.locator('span[data-slot="base"]')
    await expect(badges.first()).toBeVisible()
    const measurements = await badges.evaluateAll((elements) => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 1
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Cannot measure browser colors')
      function rgba(color: string) {
        if (!context) throw new Error('Cannot measure browser colors')
        context.clearRect(0, 0, 1, 1)
        context.fillStyle = color
        context.fillRect(0, 0, 1, 1)
        const [red = 0, green = 0, blue = 0, alpha = 0] = context.getImageData(0, 0, 1, 1).data
        return { red, green, blue, alpha: alpha / 255 }
      }
      function luminance(color: number[]) {
        const linear = color.map((channel) => {
          const value = channel / 255
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
        })
        return (linear[0] ?? 0) * 0.2126 + (linear[1] ?? 0) * 0.7152 + (linear[2] ?? 0) * 0.0722
      }
      return elements.map((element) => {
        const ancestors: Element[] = []
        for (let node: Element | null = element; node; node = node.parentElement)
          ancestors.unshift(node)
        let background = [255, 255, 255]
        for (const ancestor of ancestors) {
          const color = rgba(getComputedStyle(ancestor).backgroundColor)
          background = [color.red, color.green, color.blue].map(
            (channel, index) =>
              channel * color.alpha + (background[index] ?? 255) * (1 - color.alpha),
          )
        }
        const color = rgba(getComputedStyle(element).color)
        const foreground = [color.red, color.green, color.blue].map(
          (channel, index) =>
            channel * color.alpha + (background[index] ?? 255) * (1 - color.alpha),
        )
        const light = Math.max(luminance(foreground), luminance(background))
        const dark = Math.min(luminance(foreground), luminance(background))
        return { text: element.textContent?.trim(), contrast: (light + 0.05) / (dark + 0.05) }
      })
    })
    for (const measurement of measurements)
      expect(measurement.contrast, `${path}: ${measurement.text}`).toBeGreaterThanOrEqual(4.5)
    await test.info().attach(`badge-contrast-${path.split('?')[0].slice(1)}`, {
      body: JSON.stringify(measurements, null, 2),
      contentType: 'application/json',
    })
  }
})

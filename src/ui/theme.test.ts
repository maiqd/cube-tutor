import { themeCss } from './theme'

describe('Vietnamese fonts', () => {
  test("html[lang='vi'] switches to Vietnamese-capable bundled fonts, per theme", () => {
    expect(themeCss).toMatch(/html\[lang='vi'\]\s*\{[^}]*--ct-font: 'Be Vietnam Pro'[^}]*--ct-font-display: 'Baloo 2'/)
    expect(themeCss).toMatch(
      /html\[lang='vi'\]\[data-theme='night'\]\s*\{[^}]*--ct-font: 'Be Vietnam Pro'[^}]*--ct-font-display: 'Barlow Condensed'/,
    )
  })

  test('the English font stacks are untouched (the override is Vietnamese-only)', () => {
    expect(themeCss).toContain("--ct-font-display: ui-rounded, 'SF Pro Rounded'")
    expect(themeCss).toContain("--ct-font-display: 'Avenir Next Condensed', 'DIN Condensed'")
  })
})

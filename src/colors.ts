import type { ColorKey } from './types'

/** Single source for card colours: [background, border] in light and dark themes. */
export const PALETTE: Record<ColorKey, { light: [string, string]; dark: [string, string] }> = {
  yellow: { light: ['#FFF4BF', '#EED77A'], dark: ['#4A4220', '#6E6230'] },
  blue: { light: ['#DCEBFF', '#A9C9F2'], dark: ['#1F3550', '#2F4D72'] },
  green: { light: ['#DDF3E1', '#A6D8B0'], dark: ['#1F3D29', '#2E5A3C'] },
  pink: { light: ['#FCE1EC', '#EDB1C9'], dark: ['#4A2333', '#6B3249'] },
  purple: { light: ['#ECE3FC', '#C7B3EE'], dark: ['#33284D', '#4A3A70'] },
  gray: { light: ['#ECECEF', '#CFCFD6'], dark: ['#303036', '#45454D'] },
  orange: { light: ['#FFE6CF', '#F0BF8E'], dark: ['#4A3220', '#6E4A2E'] },
  red: { light: ['#FFDCDA', '#F0A9A4'], dark: ['#4D2523', '#713532'] },
  teal: { light: ['#D6F2EF', '#99D6CF'], dark: ['#1B3D3A', '#2A5A55'] },
  white: { light: ['#FFFFFF', '#E2E2E7'], dark: ['#26262B', '#3A3A42'] },
}

const css = Object.entries(PALETTE)
  .map(([k, v]) => `.c-${k}{--cbg:${v.light[0]};--cbd:${v.light[1]}}[data-theme=dark] .c-${k}{--cbg:${v.dark[0]};--cbd:${v.dark[1]}}`)
  .join('')
const style = document.createElement('style')
style.textContent = css
document.head.appendChild(style)

export const swatch = (c: ColorKey) => PALETTE[c].light[0]

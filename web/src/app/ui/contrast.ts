// Pure colour maths for legibility checks (WCAG 2 contrast), used by the PR
// badge's unit test and its e2e (#381). Colours are 8-bit sRGB triples.

export type Rgb = readonly [number, number, number];

export function hexRgb(hex: string): Rgb {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`not a #rrggbb colour: ${hex}`);
  return [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;
}

// CSS `color-mix(in srgb, a <share>, b)`, `share` from 0 to 1. It is also `a` at
// opacity `share` painted over an opaque `b`.
export function mixSrgb(a: Rgb, b: Rgb, share: number): Rgb {
  return a.map((v, i) => v * share + b[i] * (1 - share)) as unknown as Rgb;
}

function channel(v: number): number {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance([r, g, b]: Rgb): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

// WCAG 2's contrast ratio, from 1 to 21; 4.5 is AA for normal text.
export function contrastRatio(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

# Palettes

<div align="center">
  <a href="https://palettes.noahatkins.com">
    <img 
      alt="Palettes - One color in, a readable theme out"
      src="https://palettes.noahatkins.com/api/og"
      width="600"
    >
  </a>
</div>

## About

Pick a color and get a full light and dark theme, with every text and background pair solved for readable contrast. Copy it out for Tailwind 4, Tailwind 3 or plain CSS variables.

Start from one of 90 named colors (hello, Dad's Lawn) or bring your own.

## The palettes

Ten families of nine colors, built from color research instead of picked by eye:

- **Families.** Red, orange, yellow, green, blue, purple, pink, brown and grey (which runs toward white and black) come from Berlin and Kay's 11 basic color terms, the ones English speakers share. Teal is added because [Mylonas and MacDonald](https://discovery.ucl.ac.uk/id/eprint/1464677/) found turquoise has become a basic term too.
- **Steps.** Every family uses the same contrast ladder: each row has 1.36 times the contrast of the one above. Any two colors four rows apart clear 3:1, and five rows apart clear 4.5:1, whatever their hues.
- **Hue.** Hues drift slightly from light to dark, so dark yellow stays golden instead of turning green.

The recipes are in [`scripts/build-palettes.ts`](scripts/build-palettes.ts). Run `npm run palettes` after changing them.

## How it works

1. Your color is converted to [OKLCH](https://bottosson.github.io/posts/oklab/), which separates lightness, chroma and hue in a way that matches how colors look.
2. The page background is fixed. Every other role has a target [contrast ratio](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) against the color it sits on.
3. For each role, a binary search finds the nearest lightness that reaches the target, keeping the hue. Chroma is only reduced when a screen can't show the color.
4. If your color already passes, it's used untouched.

Drag the target line on the curve to change a ratio and watch the theme re-solve. Settings live in the URL, so any theme can be shared as a link.

The math is in [`lib/color.ts`](lib/color.ts) and [`lib/theme.ts`](lib/theme.ts), with no dependencies. Tests check every named color, in both modes, against its targets.

## Tech Stack

- [Next.js](https://nextjs.org/) - React Framework
- [Tailwind CSS](https://tailwindcss.com/) - Styling
- [TypeScript](https://www.typescriptlang.org/) - Type Safety

## Getting Started

```bash
# Clone the repository
git clone https://github.com/noahatkins/palettes.git

# Install dependencies
npm install

# Run the development server
npm run dev

# Run the tests
npm test
```

## Visit

Check out the live site at [palettes.noahatkins.com](https://palettes.noahatkins.com)

## Author

Noah Atkins - [GitHub](https://github.com/noahatkins)

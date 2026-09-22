export const THEMES = {
  light:   { name: "Aviary", dark: false, bg: "#FBFAF7", surface: "#FFFFFF", surfaceAlt: "#F3EFE7", card: "#FFFFFF", cardInk: "#23201D", line: "#ECE7DE", text: "#23201D", sub: "#9A9388", brand: "#35533F", brand2: "#6E8F6A", forest: "#9C5A52", grassland: "#A98B3E", wetland: "#4E7E86", shadow: "rgba(40,36,30,.10)" },
  journal: { name: "Field Journal", dark: true, bg: "#16241F", surface: "#1F332B", surfaceAlt: "#284035", card: "#EDE7D6", cardInk: "#1B2A24", line: "#2C4238", text: "#EDE7D8", sub: "#8FA096", brand: "#E4C374", brand2: "#C99A3C", forest: "#B4694A", grassland: "#6B8F4E", wetland: "#3E7C82", shadow: "rgba(0,0,0,.35)" },
  nightjar:{ name: "Nightjar", dark: true, bg: "#131019", surface: "#1C1826", surfaceAlt: "#29233A", card: "#F2EEFA", cardInk: "#221B33", line: "#322B46", text: "#ECE7F5", sub: "#9089A6", brand: "#E7B24E", brand2: "#F2C879", forest: "#C06A57", grassland: "#7F9E63", wetland: "#5C93C4", shadow: "rgba(0,0,0,.4)" },
} as const;
export type ThemeKey = keyof typeof THEMES;
export type Theme = (typeof THEMES)[ThemeKey];
export const AVATARS = ["🙂","🦜","🦉","🕊️","🦅","🐧","🦢","🐤","🦆","🐦","🪶","🌿"];

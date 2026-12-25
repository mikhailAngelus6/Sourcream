/*
 * Post-process the generated Tailwind CSS so every legacy neo-brutalist
 * colour utility resolves to the single kryo-style monochrome palette.
 * This keeps the templates untouched while guaranteeing one coherent theme.
 */
const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, '..', 'public', 'assets', 'css', 'styles.css');
let css = fs.readFileSync(cssPath, 'utf8');

// Legacy colour (as emitted by Tailwind) -> kryo role.
const map = {
  // yellow accent -> foreground (used for buttons/badges)
  'rgb(250 204 21 / var(--tw-bg-opacity, 1))': 'rgb(23 23 23 / var(--tw-bg-opacity, 1))',
  'rgb(250 204 21 / 0.1)': 'rgb(23 23 23 / 0.08)',
  'rgb(250 204 21 / 0.9)': 'rgb(23 23 23 / 0.9)',
  'rgb(250 204 21 / var(--tw-text-opacity, 1))': 'rgb(23 23 23 / var(--tw-text-opacity, 1))',
  'rgb(251 191 36 / var(--tw-bg-opacity, 1))': 'rgb(23 23 23 / var(--tw-bg-opacity, 1))',
  'rgb(245 158 11 / var(--tw-bg-opacity, 1))': 'rgb(23 23 23 / var(--tw-bg-opacity, 1))',
  'rgb(217 119 6 / var(--tw-bg-opacity, 1))': 'rgb(23 23 23 / var(--tw-bg-opacity, 1))',
  'rgb(253 230 138 / var(--tw-bg-opacity, 1))': 'rgb(245 245 245 / var(--tw-bg-opacity, 1))',
  'rgb(254 243 199 / var(--tw-bg-opacity, 1))': 'rgb(245 245 245 / var(--tw-bg-opacity, 1))',
  // light surfaces -> #f9f9f9
  'rgb(234 231 222 / var(--tw-bg-opacity, 1))': 'rgb(249 249 249 / var(--tw-bg-opacity, 1))',
  'rgb(234 231 222 / 0.9)': 'rgb(249 249 249 / 0.9)',
  'rgb(245 243 239 / var(--tw-bg-opacity, 1))': 'rgb(249 249 249 / var(--tw-bg-opacity, 1))',
  'rgb(227 224 213 / var(--tw-bg-opacity, 1))': 'rgb(229 229 229 / var(--tw-bg-opacity, 1))',
  'rgb(251 251 251 / var(--tw-bg-opacity, 1))': 'rgb(249 249 249 / var(--tw-bg-opacity, 1))',
  // dark card surfaces -> #1f1f1f
  'rgb(24 25 32 / var(--tw-bg-opacity, 1))': 'rgb(31 31 31 / var(--tw-bg-opacity, 1))',
  'rgb(18 19 23 / var(--tw-bg-opacity, 1))': 'rgb(31 31 31 / var(--tw-bg-opacity, 1))',
  'rgb(17 18 22 / var(--tw-bg-opacity, 1))': 'rgb(23 23 23 / var(--tw-bg-opacity, 1))',
  'rgb(30 32 41 / var(--tw-bg-opacity, 1))': 'rgb(38 38 38 / var(--tw-bg-opacity, 1))',
  'rgb(40 40 43 / var(--tw-bg-opacity, 1))': 'rgb(38 38 38 / var(--tw-bg-opacity, 1))',
  'rgb(20 21 28 / var(--tw-bg-opacity, 1))': 'rgb(23 23 23 / var(--tw-bg-opacity, 1))',
  'rgb(20 21 27 / var(--tw-bg-opacity, 1))': 'rgb(23 23 23 / var(--tw-bg-opacity, 1))',
  // text accents -> foreground or muted
  'rgb(79 70 229 / var(--tw-text-opacity, 1))': 'rgb(23 23 23 / var(--tw-text-opacity, 1))',
  'rgb(124 58 237 / var(--tw-bg-opacity, 1))': 'rgb(23 23 23 / var(--tw-bg-opacity, 1))',
  'rgb(109 40 217 / var(--tw-bg-opacity, 1))': 'rgb(23 23 23 / var(--tw-bg-opacity, 1))',
  'rgb(139 92 246 / var(--tw-bg-opacity, 1))': 'rgb(23 23 23 / var(--tw-bg-opacity, 1))',
  'rgb(5 150 105 / var(--tw-bg-opacity, 1))': 'rgb(23 23 23 / var(--tw-bg-opacity, 1))',
  'rgb(16 185 129 / var(--tw-bg-opacity, 1))': 'rgb(23 23 23 / var(--tw-bg-opacity, 1))',
  'rgb(52 211 153 / var(--tw-bg-opacity, 1))': 'rgb(23 23 23 / var(--tw-bg-opacity, 1))',
  'rgb(244 63 94 / var(--tw-bg-opacity, 1))': 'rgb(23 23 23 / var(--tw-bg-opacity, 1))',
  'rgb(218 121 0 / var(--tw-text-opacity, 1))': 'rgb(23 23 23 / var(--tw-text-opacity, 1))',
  'rgb(4 120 87 / var(--tw-text-opacity, 1))': 'rgb(23 23 23 / var(--tw-text-opacity, 1))',
  'rgb(5 150 105 / var(--tw-text-opacity, 1))': 'rgb(23 23 23 / var(--tw-text-opacity, 1))',
  'rgb(124 58 237 / var(--tw-text-opacity, 1))': 'rgb(23 23 23 / var(--tw-text-opacity, 1))',
  'rgb(244 63 94 / var(--tw-text-opacity, 1))': 'rgb(23 23 23 / var(--tw-text-opacity, 1))',
  'rgb(217 119 6 / var(--tw-text-opacity, 1))': 'rgb(23 23 23 / var(--tw-text-opacity, 1))',
  'rgb(245 158 11 / var(--tw-text-opacity, 1))': 'rgb(23 23 23 / var(--tw-text-opacity, 1))',
  'rgb(251 191 36 / var(--tw-text-opacity, 1))': 'rgb(23 23 23 / var(--tw-text-opacity, 1))',
  'rgb(109 40 217 / var(--tw-text-opacity, 1))': 'rgb(23 23 23 / var(--tw-text-opacity, 1))',
  'rgb(139 92 246 / var(--tw-text-opacity, 1))': 'rgb(23 23 23 / var(--tw-text-opacity, 1))',
  'rgb(237 233 16 / var(--tw-text-opacity, 1))': 'rgb(23 23 23 / var(--tw-text-opacity, 1))',
  // borders
  'rgb(250 204 21 / var(--tw-border-opacity, 1))': 'rgb(23 23 23 / var(--tw-border-opacity, 1))',
  'rgb(251 191 36 / var(--tw-border-opacity, 1))': 'rgb(23 23 23 / var(--tw-border-opacity, 1))',
  'rgb(245 158 11 / var(--tw-border-opacity, 1))': 'rgb(23 23 23 / var(--tw-border-opacity, 1))',
  'rgb(139 92 246 / var(--tw-border-opacity, 1))': 'rgb(23 23 23 / var(--tw-border-opacity, 1))',
  'rgb(52 211 153 / var(--tw-border-opacity, 1))': 'rgb(23 23 23 / var(--tw-border-opacity, 1))',
  'rgb(16 185 129 / var(--tw-border-opacity, 1))': 'rgb(23 23 23 / var(--tw-border-opacity, 1))',
};

for (const [from, to] of Object.entries(map)) {
  css = css.split(from).join(to);
}

// Raw hex values used by the original hand-written component rules.
css = css.replace(/#facc15/gi, '#171717');
css = css.replace(/#FDE047/gi, '#f9f9f9');
css = css.replace(/#EAB308/gi, '#171717');
css = css.replace(/#EAE7DE/gi, '#f9f9f9');
css = css.replace(/#111216/gi, '#171717');

// In dark mode, foreground accents should resolve to light, not dark.
// Scope the dark variants that use text/bg accent utilities.
const darkRoleRules = `
/* ---- kryo monochrome: dark-mode role inversion ---- */
html.dark .bg-\\[\\#FACC15\\],
html.dark .hover\\:bg-\\[\\#FACC15\\]:hover,
html.dark .bg-amber-400,
html.dark .bg-amber-500 {
  --tw-bg-opacity: 1;
  background-color: rgb(249 249 249 / var(--tw-bg-opacity, 1)) !important;
  color: rgb(23 23 23 / 1) !important;
}
html.dark .text-\\[\\#FACC15\\],
html.dark .text-amber-500,
html.dark .hover\\:text-\\[\\#FACC15\\]:hover,
html.dark .hover\\:text-indigo-600:hover,
html.dark .group:hover .group-hover\\:text-indigo-600 {
  --tw-text-opacity: 1;
  color: rgb(249 249 249 / var(--tw-text-opacity, 1)) !important;
}
`;

css += '\n' + darkRoleRules;
fs.writeFileSync(cssPath, css);
console.log(`Remapped ${Object.keys(map).length} colour tokens to the kryo palette.`);

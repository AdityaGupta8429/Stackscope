import { rule, style, script, css, classes, resource } from './define.js';

const r = rule('css');

export default [
  r('tailwind', 'Tailwind CSS', 'A utility-first CSS framework.', [
    css(/tailwindcss v\d[\d.]*/i, 95),
    css(/--tw-(?:translate-x|ring-offset|shadow|gradient-from|rotate|border-style|font-weight)/, 85),
    script(/cdn\.tailwindcss\.com|@tailwindcss\/browser/i, 95),
    // Class names alone are suggestive, so several distinct variant utilities are required.
    classes(/^(?:sm|md|lg|xl|2xl|hover|focus|dark):(?:bg|text|flex|grid|hidden|block|p[xytrbl]?|m[xytrbl]?|w|h|gap|col|items|justify|opacity|border)(?:-|$)/, 5, 55),
  ]),
  r('bootstrap', 'Bootstrap', 'A component-based CSS framework with a 12-column grid.', [
    css(/Bootstrap\s+v\d[\d.]*/, 95),
    style(/\/bootstrap(?:\.bundle)?(?:\.min)?\.css|bootstrap@\d/i, 90),
    script(/\/bootstrap(?:\.bundle)?(?:\.min)?\.js|bootstrap@\d/i, 85),
    css(/--bs-(?:primary|body-color|gutter-x)\b/, 80),
    classes(/^col-(?:sm|md|lg|xl)-(?:\d{1,2})$/, 2, 40),
    classes(/^(?:navbar-expand-(?:sm|md|lg|xl)|navbar-toggler|btn-(?:outline-)?(?:primary|secondary))$/, 2, 30),
  ]),
  r('bulma', 'Bulma', 'A Flexbox-based CSS framework.', [
    style(/\/bulma(?:\.min)?\.css|bulma@\d/i, 90),
    css(/bulma\.io/i, 90),
  ]),
  r('foundation', 'Foundation', 'A responsive front-end framework.', [
    style(/\/foundation(?:\.min)?\.css|foundation-sites@\d/i, 90),
  ]),
  r('mui', 'Material UI', 'A React component library following Material Design.', [
    classes(/^Mui[A-Z][A-Za-z]+-root$/, 2, 90),
  ], ['react']),
  r('chakra', 'Chakra UI', 'A React component library with style props.', [
    css(/--chakra-(?:colors|space|fonts)-/, 90),
    classes(/^chakra-/, 2, 85),
  ], ['react']),
  r('fontawesome', 'Font Awesome', 'An icon font and SVG icon set.', [
    resource(/font-?awesome|kit\.fontawesome\.com/i, 90),
    classes(/^fa-[a-z-]+$/, 3, 40),
  ]),
];

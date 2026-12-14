import { rule, script, inline, js, attr, classes, resource } from './define.js';

const r = rule('libraries');

export default [
  r('jquery', 'jQuery', 'A long-standing library for DOM manipulation and events.', [
    script(/\/jquery(?:[.-]\d+(?:\.\d+)*)?(?:\.slim)?(?:\.min)?\.js/i, 90),
    script(/\/jquery@\d|\/ajax\/libs\/jquery\//i, 90),
    js(/jQuery JavaScript Library v|jQuery requires a window with a document/, 90),
    inline(/\bjQuery\(\s*(?:document|function)/, 45),
  ]),
  r('lodash', 'Lodash', 'Utility functions for arrays, objects and collections.', [
    script(/\/lodash(?:\.core)?(?:\.min)?\.js|\/lodash@\d/i, 85),
  ]),
  r('gsap', 'GSAP', 'A timeline-based animation library.', [
    script(/\/gsap(?:\.min)?\.js|\/gsap@\d|\/TweenMax(?:\.min)?\.js|ScrollTrigger(?:\.min)?\.js/i, 85),
    js(/GreenSock|gsap\.registerPlugin|_gsScope/, 60),
  ]),
  r('threejs', 'Three.js', 'A 3D graphics library built on WebGL.', [
    script(/\/three(?:\.module)?(?:\.min)?\.js|\/three@\d/i, 85),
    js(/THREE\.WebGLRenderer|__THREE__/, 85),
  ]),
  r('d3', 'D3', 'A library for data-driven graphics.', [
    script(/\/d3(?:\.v\d)?(?:\.min)?\.js|\/d3@\d/i, 85),
  ]),
  r('alpine', 'Alpine.js', 'Lightweight behaviour written directly in HTML attributes.', [
    script(/alpinejs|\/alpine(?:\.min)?\.js/i, 80),
    attr(/^x-data$/, 55),
  ]),
  r('htmx', 'htmx', 'Server-driven interactivity through HTML attributes.', [
    script(/\/htmx(?:\.org)?(?:@[\d.]+)?(?:\/dist\/htmx)?(?:\.min)?\.js|htmx\.org@/i, 90),
    attr(/^hx-(?:get|post|swap|target|trigger)$/, 60),
  ]),
  r('swiper', 'Swiper', 'A touch-friendly slider component.', [
    script(/swiper(?:-bundle)?(?:\.min)?\.js|\/swiper@\d/i, 85),
    classes(/^swiper(?:-wrapper|-slide)$/, 2, 70),
  ]),
  r('webpack', 'webpack', 'A module bundler used to build front-end assets.', [
    js(/webpackChunk[\w$]*|__webpack_require__/, 85),
    inline(/webpackChunk[\w$]*|__webpack_require__/, 85),
  ]),
  r('vite', 'Vite', 'A front-end build tool and development server.', [
    js(/__vite__mapDeps|__VITE_PRELOAD__|vite:preloadError/, 85),
    resource(/\/@vite\/client/, 95),
  ]),
];

import { rule, script, attr, idAttr, inline, js, tag, resource, meta, css, classes, header } from './define.js';

const r = rule('frontend');

export default [
  r('react', 'React', 'A JavaScript library for building interfaces from components.', [
    js(/react\.(?:transitional\.)?element\b|__SECRET_INTERNALS_DO_NOT_USE|Minified React error #/, 90),
    script(/\/react(?:-dom)?(?:\.production|\.development)?(?:\.min)?\.js|\/react(?:-dom)?@\d/i, 85),
    attr(/^data-reactroot$|^data-reactid$/, 90),
    inline(/__REACT_DEVTOOLS_GLOBAL_HOOK__|ReactDOM\.(?:hydrate|render|createRoot)/, 60),
  ]),
  r('nextjs', 'Next.js', 'A React framework with server rendering and file-based routing.', [
    idAttr(/^__NEXT_DATA__$/, 95),
    resource(/\/_next\/static\//, 90),
    inline(/self\.__next_f/, 90),
    header('x-powered-by', /next\.js/i, 95),
    idAttr(/^__next$/, 40),
  ], ['react']),
  r('gatsby', 'Gatsby', 'A React framework for statically generated sites.', [
    idAttr(/^___gatsby$/, 90),
    meta('generator', /gatsby/i, 95),
    resource(/\/page-data\/.+page-data\.json/, 60),
  ], ['react']),
  r('remix', 'Remix', 'A React framework built around web standards and server loaders.', [
    inline(/__remixContext|__remixManifest/, 90),
  ], ['react']),
  r('vue', 'Vue.js', 'A progressive framework for reactive user interfaces.', [
    attr(/^data-v-[0-9a-f]{8}$/, 85),
    attr(/^data-v-app$|^data-server-rendered$/, 85),
    script(/\/vue(?:\.global|\.runtime)?(?:\.prod)?(?:\.min)?\.js|\/vue@\d/i, 85),
    js(/__VUE_HMR_RUNTIME__|__vue_app__|__VUE__/, 85),
  ]),
  r('nuxt', 'Nuxt', 'A Vue framework with server rendering and file-based routing.', [
    resource(/\/_nuxt\//, 85),
    idAttr(/^__nuxt$|^__NUXT_DATA__$/, 85),
    inline(/window\.__NUXT__/, 90),
  ], ['vue']),
  r('angular', 'Angular', "Google's TypeScript framework for web applications.", [
    attr(/^ng-version$/, 95),
    attr(/^_ng(?:host|content)-/, 85),
    tag(/^app-root$/, 30),
    js(/ɵɵdefineComponent|ng-reflect-/, 70),
  ]),
  r('angularjs', 'AngularJS', 'The original 1.x Angular framework, no longer maintained.', [
    script(/\/angular(?:js)?[.-]?[\d.]*(?:\.min)?\.js/i, 70),
    attr(/^ng-app$|^ng-controller$/, 70),
  ]),
  r('svelte', 'Svelte', 'A compiler that turns components into small, direct DOM code.', [
    classes(/^svelte-[a-z0-9]{5,8}$/, 1, 85),
    js(/__svelte|svelte\.dev\/e\//, 85),
  ]),
  r('sveltekit', 'SvelteKit', 'The application framework for Svelte.', [
    resource(/\/_app\/immutable\//, 90),
    attr(/^data-sveltekit-/, 80),
  ], ['svelte']),
  r('astro', 'Astro', 'A content-focused framework that ships little JavaScript by default.', [
    meta('generator', /^astro/i, 95),
    tag(/^astro-island$/, 90),
    attr(/^data-astro-(?:cid|source)/, 85),
    resource(/\/_astro\//, 60),
  ]),
  r('preact', 'Preact', 'A small alternative to React with a compatible API.', [
    script(/\/preact(?:@|\.min|\.umd|\/dist)/i, 80),
    js(/__PREACT_DEVTOOLS__/, 80),
  ]),
  r('solid', 'SolidJS', 'A reactive UI library with fine-grained updates.', [
    inline(/_\$HY\s*=|_\$HY\.init/, 80),
  ]),
  r('qwik', 'Qwik', 'A framework that resumes server-rendered pages without hydration.', [
    attr(/^q:container$/, 95),
  ]),
];

export const CATEGORIES = [
  ['frontend', 'Frontend frameworks'],
  ['libraries', 'JavaScript libraries'],
  ['css', 'CSS frameworks'],
  ['cms', 'CMS platforms'],
  ['ecommerce', 'Ecommerce platforms'],
  ['analytics', 'Analytics and tracking'],
  ['hosting', 'Hosting indicators'],
  ['cdn', 'CDN and infrastructure'],
  ['server', 'Server technologies'],
  ['security', 'Security technologies'],
];
export const categoryName = (id) => CATEGORIES.find(([key]) => key === id)?.[1] || id;

export const METRIC_INFO = {
  fcp: ['First Contentful Paint', 'When the first text or image appears.'],
  lcp: ['Largest Contentful Paint', 'When the main content appears. Good is 2.5 s or less.'],
  tbt: ['Total Blocking Time', 'How long scripts stop the page responding. Good is under 200 ms.'],
  cls: ['Cumulative Layout Shift', 'How much the layout jumps while loading. Good is 0.1 or less.'],
  si: ['Speed Index', 'How quickly the visible page fills in.'],
};
export const SCORE_INFO = [
  ['performance', 'Performance'],
  ['accessibility', 'Accessibility'],
  ['best-practices', 'Best Practices'],
  ['seo', 'SEO'],
];

const text = (value) => String(value || '').replace(/\s+/g, ' ').trim();
const finding = (status, label, detail) => ({ status, label, detail });

export function inspectSeo({ $, url, headers, meta, robotsTxt, sitemap }) {
  const title = text($('head > title').first().text() || $('title').first().text()).slice(0, 300);
  const description = text(meta.description?.[0]).slice(0, 600);
  const headings = $('h1,h2,h3,h4,h5,h6').map((_, el) => ({
    level: Number(el.tagName[1]),
    text: text($(el).text()).slice(0, 140),
  })).get();
  const counts = Object.fromEntries([1, 2, 3, 4, 5, 6].map((l) => [`h${l}`, headings.filter((h) => h.level === l).length]));
  const skipped = headings.some((h, i) => i > 0 && h.level - headings[i - 1].level > 1);

  let canonical = $('link[rel="canonical"]').attr('href') || null;
  if (canonical) {
    try {
      canonical = new URL(canonical, url).href;
    } catch { /* keep the raw value */ }
  }

  const og = Object.fromEntries(
    Object.entries(meta).filter(([k]) => k.startsWith('og:') || k.startsWith('twitter:')).map(([k, v]) => [k, text(v[0]).slice(0, 400)]),
  );
  const images = $('img');
  const missingAlt = images.filter((_, el) => $(el).attr('alt') === undefined);
  const robotsMeta = text(meta.robots?.[0]) || null;
  const xRobots = headers['x-robots-tag'] ? String(headers['x-robots-tag']) : null;
  const noindex = /noindex|\bnone\b/i.test(`${robotsMeta} ${xRobots}`);

  const findings = [
    !title ? finding('issue', 'Page title', 'No <title> element was found.')
      : title.length > 65 || title.length < 10 ? finding('note', 'Page title', `${title.length} characters. Around 10 to 65 usually displays in full.`)
        : finding('pass', 'Page title', `${title.length} characters.`),
    !description ? finding('issue', 'Meta description', 'No meta description was found.')
      : description.length > 165 || description.length < 50 ? finding('note', 'Meta description', `${description.length} characters. Around 50 to 165 usually displays in full.`)
        : finding('pass', 'Meta description', `${description.length} characters.`),
    counts.h1 === 1 ? finding('pass', 'Main heading', 'Exactly one H1.')
      : finding('note', 'Main heading', counts.h1 === 0 ? 'No H1 in the initial HTML.' : `${counts.h1} H1 elements.`),
    skipped ? finding('note', 'Heading order', 'At least one heading level is skipped.') : finding('pass', 'Heading order', 'No skipped levels.'),
    canonical ? finding('pass', 'Canonical URL', canonical) : finding('note', 'Canonical URL', 'No canonical link declared.'),
    og['og:title'] && og['og:image'] ? finding('pass', 'Open Graph', 'Title and image are declared.')
      : finding('note', 'Open Graph', 'og:title or og:image is missing, so link previews may be plain.'),
    noindex ? finding('issue', 'Indexing', 'This page asks search engines not to index it (noindex).')
      : finding('pass', 'Indexing', 'No noindex directive found.'),
    missingAlt.length ? finding('note', 'Image alt text', `${missingAlt.length} of ${images.length} images have no alt attribute.`)
      : finding('pass', 'Image alt text', images.length ? `All ${images.length} images have an alt attribute.` : 'No images in the initial HTML.'),
    meta.viewport ? finding('pass', 'Mobile viewport', 'A viewport meta tag is set.') : finding('issue', 'Mobile viewport', 'No viewport meta tag.'),
    $('html').attr('lang') ? finding('pass', 'Language', `lang="${$('html').attr('lang').slice(0, 20)}"`) : finding('note', 'Language', 'No lang attribute on <html>.'),
    sitemap.found ? finding('pass', 'Sitemap', sitemap.url) : finding('note', 'Sitemap', sitemap.detail),
  ];

  return {
    title,
    description,
    headings: headings.slice(0, 60),
    headingCounts: counts,
    canonical,
    openGraph: og,
    robots: { meta: robotsMeta, header: xRobots, txt: robotsTxt, noindex },
    images: {
      total: images.length,
      missingAlt: missingAlt.length,
      examples: missingAlt.slice(0, 5).map((_, el) => String($(el).attr('src') || '(no src)').slice(0, 160)).get(),
    },
    sitemap,
    findings,
  };
}

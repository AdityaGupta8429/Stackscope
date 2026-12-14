/** Turns one HTTP response (plus a few of its assets) into the evidence that rules match against. */
import * as cheerio from 'cheerio';

const absolute = (value, base) => {
  try {
    return new URL(value, base).href;
  } catch {
    return null;
  }
};

export function buildSignals({ url, headers = {}, html = '', cssFiles = [], jsFiles = [], cnames = [] }) {
  const $ = cheerio.load(html);
  const attrList = (selector, attr) =>
    $(selector).map((_, el) => $(el).attr(attr)).get().filter(Boolean).map((v) => absolute(v, url)).filter(Boolean);

  const scripts = attrList('script[src]', 'src');
  const styles = attrList('link[rel~="stylesheet"][href]', 'href');
  // Only links that load something. A canonical or preconnect hint is not evidence of use.
  const assetLinks = attrList('link[rel~="stylesheet"][href], link[rel~="preload"][href], link[rel~="modulepreload"][href], link[rel~="icon"][href]', 'href');
  const images = attrList('img[src]', 'src');
  // An image hotlinked from another site says nothing about how this one is built.
  const siteHost = new URL(url).hostname.replace(/^www\./, '');
  const ownImages = images.filter((src) => {
    const host = new URL(src).hostname.replace(/^www\./, '');
    return host === siteHost || host.endsWith(`.${siteHost}`);
  });

  const meta = {};
  $('meta').each((_, el) => {
    const key = ($(el).attr('name') || $(el).attr('property') || $(el).attr('http-equiv') || '').toLowerCase();
    if (key) (meta[key] ||= []).push($(el).attr('content') || '');
  });

  const classCounts = new Map();
  $('[class]').slice(0, 6000).each((_, el) => {
    for (const name of String($(el).attr('class')).split(/\s+/)) {
      if (name) classCounts.set(name, (classCounts.get(name) || 0) + 1);
    }
  });

  const attributes = new Set();
  $('*').slice(0, 6000).each((_, el) => {
    for (const name of Object.keys(el.attribs || {})) attributes.add(name);
  });

  const inline = $('script:not([src])').map((_, el) => $(el).text()).get().join('\n').slice(0, 600_000);
  const inlineCss = $('style').map((_, el) => $(el).text()).get().join('\n');

  const setCookie = headers['set-cookie'];
  const cookies = (Array.isArray(setCookie) ? setCookie : setCookie ? [setCookie] : [])
    .map((c) => c.split('=')[0].trim());

  return {
    $,
    url,
    headers,
    scripts,
    styles,
    resources: [...new Set([...scripts, ...assetLinks, ...ownImages])],
    images,
    meta,
    classCounts,
    attributes: [...attributes],
    ids: $('[id]').map((_, el) => $(el).attr('id')).get().slice(0, 3000),
    tags: [...new Set($('*').slice(0, 6000).map((_, el) => el.tagName).get())],
    inline,
    css: [inlineCss, ...cssFiles].join('\n'),
    js: jsFiles.join('\n'),
    cookies,
    cnames,
  };
}

import { rule, image, resource, meta, header, inline, cookie, attr, cname, script, classes } from './define.js';

const cms = rule('cms');
const shop = rule('ecommerce');

export default [
  cms('wordpress', 'WordPress', 'An open-source content management system.', [
    resource(/\/wp-content\/(?:themes|plugins|uploads)\//, 85),
    resource(/\/wp-includes\//, 85),
    meta('generator', /^wordpress/i, 95),
    header('link', /api\.w\.org/i, 90),
    resource(/\/wp-json\b/, 40),
  ]),
  cms('drupal', 'Drupal', 'An open-source CMS for structured content.', [
    meta('generator', /drupal/i, 95),
    header('x-generator', /drupal/i, 95),
    header('x-drupal-cache', null, 90),
    resource(/\/sites\/(?:default|all)\/(?:files|themes|modules)\//, 70),
    inline(/drupalSettings|Drupal\.settings/, 70),
  ]),
  cms('joomla', 'Joomla', 'An open-source content management system.', [
    meta('generator', /joomla/i, 95),
    resource(/\/media\/(?:jui|system)\/js\//, 60),
  ]),
  cms('ghost', 'Ghost', 'A publishing platform for blogs and newsletters.', [
    meta('generator', /^ghost/i, 95),
    script(/\/ghost\/api\/|sodo-search/i, 60),
  ]),
  cms('webflow', 'Webflow', 'A visual website builder with hosted publishing.', [
    meta('generator', /webflow/i, 95),
    attr(/^data-wf-(?:page|site)$/, 90),
    resource(/(?:assets\.website-files\.com|cdn\.prod\.website-files\.com)/, 80),
  ]),
  cms('wix', 'Wix', 'A hosted website builder.', [
    meta('generator', /wix\.com/i, 95),
    resource(/static\.(?:wixstatic|parastorage)\.com/, 90),
    header('x-wix-request-id', null, 90),
  ]),
  cms('squarespace', 'Squarespace', 'A hosted website builder and commerce platform.', [
    resource(/(?:static1|assets)\.squarespace\.com|squarespace-cdn\.com/, 90),
    header('server', /squarespace/i, 95),
    inline(/Static\.SQUARESPACE_CONTEXT/, 90),
  ]),
  cms('contentful', 'Contentful', 'A headless content platform delivered over APIs.', [
    image(/(?:images|assets|videos)\.ctfassets\.net/, 70),
  ]),
  cms('sanity', 'Sanity', 'A headless content platform.', [
    image(/cdn\.sanity\.io/, 70),
  ]),
  cms('hubspot-cms', 'HubSpot CMS', "HubSpot's hosted content system.", [
    meta('generator', /hubspot/i, 95),
    header('x-hs-hub-id', null, 75),
  ]),

  shop('shopify', 'Shopify', 'A hosted ecommerce platform.', [
    resource(/cdn\.shopify\.com|\/cdn\/shop\//, 90),
    header('x-shopid', null, 95),
    header('powered-by', /shopify/i, 95),
    inline(/Shopify\.(?:theme|shop)\b/, 85),
    cookie(/^_shopify_/, 85),
    cname(/\.myshopify\.com\.?$/, 95),
  ]),
  shop('woocommerce', 'WooCommerce', 'An ecommerce plugin for WordPress.', [
    resource(/\/wp-content\/plugins\/woocommerce\//, 95),
    meta('generator', /woocommerce/i, 95),
    classes(/^woocommerce(?:-page|-no-js)?$/, 1, 60),
    cookie(/^woocommerce_/, 85),
  ], ['wordpress']),
  shop('magento', 'Magento / Adobe Commerce', 'An ecommerce platform from Adobe.', [
    inline(/Magento_[A-Z][A-Za-z]+/, 85),
    resource(/\/static\/version\d+\/frontend\//, 80),
    cookie(/^mage-|^X-Magento/i, 85),
    header('x-magento-tags', null, 95),
  ]),
  shop('bigcommerce', 'BigCommerce', 'A hosted ecommerce platform.', [
    resource(/cdn\d*\.bigcommerce\.com/, 90),
  ]),
  shop('prestashop', 'PrestaShop', 'An open-source ecommerce platform.', [
    meta('generator', /prestashop/i, 95),
    cookie(/^PrestaShop-/, 90),
  ]),
  shop('stripe', 'Stripe.js', "Stripe's client library for taking payments.", [
    script(/js\.stripe\.com\//, 95),
  ]),
];

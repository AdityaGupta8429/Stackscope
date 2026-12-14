import { rule, header, cookie, cname, resource } from './define.js';

const hosting = rule('hosting');
const cdn = rule('cdn');

export default [
  hosting('vercel', 'Vercel', 'A hosting platform for front-end applications.', [
    header('x-vercel-id', null, 95),
    header('server', /^vercel/i, 90),
    cname(/vercel-dns[\w-]*\.com|\.vercel\.app/i, 90),
  ]),
  hosting('netlify', 'Netlify', 'A hosting platform for static and serverless sites.', [
    header('x-nf-request-id', null, 95),
    header('server', /^netlify/i, 95),
    cname(/\.netlify\.(?:app|com)/i, 90),
  ]),
  hosting('github-pages', 'GitHub Pages', 'Static hosting from GitHub repositories.', [
    header('server', /^github\.com/i, 90),
    header('x-github-request-id', null, 45),
    cname(/\.github\.io\.?$/i, 90),
  ]),
  hosting('heroku', 'Heroku', 'A managed application platform.', [
    header('via', /vegur/i, 85),
    cname(/\.herokudns\.com|\.herokuapp\.com/i, 90),
  ]),
  hosting('aws', 'Amazon Web Services', 'Cloud hosting signalled by AWS response headers or DNS.', [
    header('server', /AmazonS3|awselb|AmazonEC2/i, 90),
    header('x-amz-request-id', null, 70),
    cname(/\.(?:elb\.amazonaws\.com|elasticbeanstalk\.com|amplifyapp\.com|s3[\w.-]*\.amazonaws\.com)/i, 90),
  ]),
  hosting('azure', 'Microsoft Azure', 'Cloud hosting signalled by Azure headers or DNS.', [
    header('x-azure-ref', null, 85),
    cname(/\.(?:azurewebsites\.net|azureedge\.net|azurefd\.net|trafficmanager\.net)/i, 90),
  ]),
  hosting('google-cloud', 'Google Cloud', 'Traffic served through Google front ends.', [
    header('server', /^(?:Google Frontend|gws|GSE)$/i, 85),
    header('via', /^1\.1 google/i, 70),
  ]),
  hosting('fly', 'Fly.io', 'A platform that runs applications close to users.', [
    header('fly-request-id', null, 95),
  ]),
  hosting('render', 'Render', 'A managed application platform.', [
    header('x-render-origin-server', null, 95),
    cname(/\.onrender\.com/i, 90),
  ]),
  hosting('firebase-hosting', 'Firebase Hosting', 'Static and app hosting from Google.', [
    cname(/\.(?:web\.app|firebaseapp\.com)/i, 90),
  ]),

  cdn('cloudflare', 'Cloudflare', 'A CDN, DNS and edge security network.', [
    header('cf-ray', null, 95),
    header('server', /^cloudflare/i, 90),
    header('cf-cache-status', null, 70),
    cookie(/^__cf_bm$|^cf_clearance$/, 80),
  ]),
  cdn('cloudfront', 'Amazon CloudFront', "Amazon's content delivery network.", [
    header('x-amz-cf-id', null, 95),
    header('via', /cloudfront/i, 90),
    header('x-cache', /cloudfront/i, 85),
  ]),
  cdn('fastly', 'Fastly', 'An edge cloud and CDN.', [
    header('x-fastly-request-id', null, 95),
    header('x-served-by', /^cache-[a-z0-9-]+/i, 70),
    cname(/\.fastly\.net/i, 90),
  ]),
  cdn('akamai', 'Akamai', 'A large content delivery network.', [
    header('server', /AkamaiGHost|AkamaiNetStorage/i, 95),
    header('x-akamai-transformed', null, 90),
    cname(/\.(?:edgekey|edgesuite|akamaiedge)\.net/i, 90),
  ]),
  cdn('jsdelivr', 'jsDelivr', 'A public CDN for open-source packages.', [
    resource(/cdn\.jsdelivr\.net/, 90),
  ]),
  cdn('cdnjs', 'cdnjs', 'A public CDN for front-end libraries.', [
    resource(/cdnjs\.cloudflare\.com/, 90),
  ]),
  cdn('unpkg', 'unpkg', 'A CDN that serves files from npm packages.', [
    resource(/\/\/unpkg\.com\//, 90),
  ]),
  cdn('google-fonts', 'Google Fonts', 'Hosted web fonts from Google.', [
    resource(/fonts\.(?:googleapis|gstatic)\.com/, 95),
  ]),
];

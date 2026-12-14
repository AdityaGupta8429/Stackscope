import HeroField from '../components/HeroField.jsx';
import Library from '../components/Library.jsx';
import ScanForm from '../components/ScanForm.jsx';
import { Link } from '../components/Brand.jsx';
import { Reveal } from '../lib/motion.jsx';

const STEPS = [
  ['Fetch', 'The server requests the public page, its headers, a few stylesheets and scripts, robots.txt and the sitemap.'],
  ['Match', 'Independent signature rules test that evidence. Each detection keeps the lines that triggered it.'],
  ['Report', 'Technology, SEO and security findings arrive first. PageSpeed results follow when Google has measured the page.'],
];
const FEATURES = [
  ['Evidence with every finding', 'See the header, script address or markup behind each detection, graded High, Medium or Low.', '/#scanner', 'Scan a website'],
  ['Mobile and desktop performance', 'Lighthouse scores and Core Web Vitals from Google PageSpeed Insights, kept separate by device.', '/#scanner', 'Measure a page'],
  ['Side-by-side comparison', 'Put two sites next to each other: frameworks, CMS, hosting, CDN and scores.', '/compare', 'Compare two sites'],
  ['History and PDF export', 'Reopen, favourite and export reports. They stay in your browser.', '/history', 'View history'],
];

export default function Home() {
  return (
    <>
      <section id="scanner" className="grid-paper border-b border-line">
        <div className="wrap grid items-center gap-8 py-12 lg:grid-cols-[1.2fr_0.8fr] lg:py-16">
          <div>
            <p className="label mb-6">Stackscope / Intelligence / 01</p>
            <h1 className="display">Every website has a story <em>beneath the surface.</em></h1>
            <p className="lede mt-7 mb-8">Discover the technologies, infrastructure and performance behind any website. One scan. A complete picture.</p>
            <ScanForm />
          </div>
          <HeroField />
        </div>
      </section>

      <section className="wrap pt-24" aria-labelledby="how">
        <Reveal>
          <h2 id="how" className="h-section max-w-2xl">From one address to a <em>documented</em> answer</h2>
        </Reveal>
        <ol className="mt-12 grid gap-10 md:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <Reveal as="li" key={title} className="border-t border-ink pt-5">
              <p className="muted text-sm tabular-nums">{i + 1}</p>
              <h3 className="mt-6 mb-3 text-2xl">{title}</h3>
              <p className="muted">{text}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      <section id="features" className="wrap pt-28" aria-labelledby="features-h">
        <Reveal className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <h2 id="features-h" className="h-section">Built to show its <em>working</em></h2>
          <ul className="border-t border-ink">
            {FEATURES.map(([title, text, to, action]) => (
              <li key={title} className="border-b border-line py-6">
                <h3 className="text-2xl">{title}</h3>
                <p className="muted mt-2 max-w-lg">{text}</p>
                <Link to={to} className="mt-3 inline-block text-sm font-medium text-cobalt underline-offset-4 hover:underline">{action}</Link>
              </li>
            ))}
          </ul>
        </Reveal>
      </section>

      <section className="wrap pt-28" aria-labelledby="library">
        <Reveal>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 id="library" className="h-section">The technology <em>library</em></h2>
            <Link to="/database" className="btn">Browse every signature</Link>
          </div>
          <Library limit={10} />
        </Reveal>
      </section>
    </>
  );
}

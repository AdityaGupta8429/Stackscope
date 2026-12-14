import Library from '../components/Library.jsx';
import { Link, PageHeader } from '../components/Brand.jsx';

export function Database() {
  return (
    <>
      <PageHeader crumb="Database" index="04" title={<>Every signature the engine <em>knows</em></>}>This list is read from the running detection engine, so it matches what a scan can actually find.</PageHeader>
      <div className="wrap"><Library /></div>
    </>
  );
}

function Prose({ crumb, index, title, sections }) {
  return (
    <>
      <PageHeader crumb={crumb} index={index} title={title} />
      <div className="wrap">
        {sections.map(([heading, text]) => (
          <section key={heading} className="grid gap-3 border-t border-line py-8 md:grid-cols-[1fr_2fr]">
            <h2 className="text-2xl">{heading}</h2>
            <p className="muted max-w-2xl">{text}</p>
          </section>
        ))}
      </div>
    </>
  );
}

export const About = () => (
  <Prose crumb="About" index="05" title={<>Evidence before <em>conclusions</em></>} sections={[
    ['What it does', "STACKSCOPE inspects what a website sends to any visitor and reports the technologies, search signals, security configuration and performance it can support with evidence."],
    ['How confidence works', 'High means a conclusive marker or several strong ones. Medium means one strong indicator. Low means a suggestive pattern that could have another explanation.'],
    ['What it cannot see', 'Private back ends, databases and services with no public trace are invisible. Pages are read without running JavaScript, so browser-rendered content can be missed. No match does not prove absence.'],
  ]} />
);
export const Privacy = () => (
  <Prose crumb="Privacy" index="06" title="Privacy" sections={[
    ['What is sent', 'The address you enter goes to the STACKSCOPE server, which requests that website. If performance analysis is configured, the address also goes to Google PageSpeed Insights.'],
    ['What is stored', 'Reports, favourites and preferences are stored in your browser. The application keeps no database. Whoever hosts it may keep ordinary server logs.'],
    ['Removing data', 'Use Clear history, or clear this site’s data in your browser.'],
  ]} />
);
export const Terms = () => (
  <Prose crumb="Terms" index="07" title="Terms" sections={[
    ['Acceptable use', 'Scan public websites only, and respect their terms. Do not use the service to probe networks or to overload a site.'],
    ['No warranty', 'Findings are automated observations of a single moment. They can be incomplete or wrong, and are not a security audit.'],
    ['Note for operators', 'This is placeholder wording for the software. Replace it with terms reviewed for your organisation before offering a public service.'],
  ]} />
);
export const NotFound = () => (
  <><PageHeader crumb="Not found" index="404" title="There is no page here" /><div className="wrap"><Link to="/" className="btn">Go to the scanner</Link></div></>
);

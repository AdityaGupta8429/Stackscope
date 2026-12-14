/**
 * Rule-based detection. Each rule lists independent signals with a weight (0-100).
 * A detection's score is the sum of the weights of the signals that actually matched.
 */
export const THRESHOLDS = { High: 85, Medium: 55, Low: 30 };

const short = (text, max = 110) => {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
};

const firstMatch = (list, re) => list.find((item) => re.test(item));
const snippet = (text, re) => {
  const m = re.exec(text);
  return m ? short(m[0], 80) : null;
};

/** One matcher per signal type. Returns a human-readable piece of evidence, or null. */
const matchers = {
  header: (s, { name, pattern }) => {
    const value = s.headers[name];
    if (value === undefined) return null;
    const text = Array.isArray(value) ? value.join(', ') : String(value);
    return !pattern || pattern.test(text) ? `Response header ${name}: ${short(text, 80)}` : null;
  },
  cookie: (s, { pattern }) => {
    const hit = firstMatch(s.cookies, pattern);
    return hit ? `Cookie set by the response: ${short(hit, 60)}` : null;
  },
  script: (s, { pattern }) => {
    const hit = firstMatch(s.scripts, pattern);
    return hit ? `Script loaded: ${short(hit)}` : null;
  },
  style: (s, { pattern }) => {
    const hit = firstMatch(s.styles, pattern);
    return hit ? `Stylesheet loaded: ${short(hit)}` : null;
  },
  resource: (s, { pattern }) => {
    const hit = firstMatch(s.resources, pattern);
    return hit ? `Resource URL: ${short(hit)}` : null;
  },
  image: (s, { pattern }) => {
    const hit = firstMatch(s.images, pattern);
    return hit ? `Image served from: ${short(hit)}` : null;
  },
  meta: (s, { name, pattern }) => {
    const hit = s.meta[name]?.find((v) => !pattern || pattern.test(v));
    return hit !== undefined ? `Meta ${name}: ${short(hit, 80)}` : null;
  },
  attr: (s, { pattern }) => {
    const hit = firstMatch(s.attributes, pattern);
    return hit ? `HTML attribute present: ${hit}` : null;
  },
  id: (s, { pattern }) => {
    const hit = firstMatch(s.ids, pattern);
    return hit ? `Element with id="${short(hit, 40)}"` : null;
  },
  tag: (s, { pattern }) => {
    const hit = firstMatch(s.tags, pattern);
    return hit ? `Custom element <${hit}>` : null;
  },
  /** Requires `min` distinct class names matching the pattern. */
  classes: (s, { pattern, min = 1 }) => {
    const hits = [...s.classCounts.keys()].filter((c) => pattern.test(c));
    return hits.length >= min ? `${hits.length} matching class names, e.g. ${hits.slice(0, 4).join(', ')}` : null;
  },
  inline: (s, { pattern }) => {
    const hit = snippet(s.inline, pattern);
    return hit ? `Inline script contains: ${hit}` : null;
  },
  css: (s, { pattern }) => {
    const hit = snippet(s.css, pattern);
    return hit ? `CSS contains: ${hit}` : null;
  },
  js: (s, { pattern }) => {
    const hit = snippet(s.js, pattern);
    return hit ? `JavaScript bundle contains: ${hit}` : null;
  },
  cname: (s, { pattern }) => {
    const hit = firstMatch(s.cnames, pattern);
    return hit ? `DNS CNAME points to ${hit}` : null;
  },
};

const confidenceFor = (score) =>
  score >= THRESHOLDS.High ? 'High' : score >= THRESHOLDS.Medium ? 'Medium' : score >= THRESHOLDS.Low ? 'Low' : null;

const RANK = { High: 3, Medium: 2, Low: 1 };

export function detect(signals, rules) {
  const found = new Map();
  for (const rule of rules) {
    const evidence = [];
    let score = 0;
    for (const signal of rule.signals) {
      const hit = matchers[signal.type](signals, signal);
      if (hit) {
        evidence.push(hit);
        score += signal.weight;
      }
    }
    const confidence = confidenceFor(score);
    if (confidence) found.set(rule.id, { rule, confidence, evidence });
  }

  // Implications (e.g. Next.js implies React), never stronger than the parent detection.
  const queue = [...found.values()];
  while (queue.length) {
    const parent = queue.shift();
    for (const id of parent.rule.implies || []) {
      const rule = rules.find((r) => r.id === id);
      if (!rule) continue;
      const note = `Implied by ${parent.rule.name}, which was detected on this page`;
      const existing = found.get(id);
      if (!existing) {
        const entry = { rule, confidence: parent.confidence, evidence: [note] };
        found.set(id, entry);
        queue.push(entry);
      } else if (!existing.evidence.includes(note)) {
        existing.evidence.push(note);
        if (RANK[parent.confidence] > RANK[existing.confidence]) existing.confidence = parent.confidence;
      }
    }
  }

  return [...found.values()]
    .map(({ rule, confidence, evidence }) => ({
      id: rule.id,
      name: rule.name,
      category: rule.category,
      description: rule.description,
      confidence,
      evidence: evidence.slice(0, 5),
    }))
    .sort((a, b) => RANK[b.confidence] - RANK[a.confidence] || a.name.localeCompare(b.name));
}

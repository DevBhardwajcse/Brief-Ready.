export const TRACKED_INVENTION_TERMS: readonly string[] = [
  'Next.js',
  'REST API',
  'payment gateway',
  'admin panel',
  'contact form',
  'mobile app',
  'dark mode',
  'authentication',
  'responsive',
  'deployment',
  'dashboard',
  'maintenance',
  'analytics',
  'database',
  'Tailwind',
  'timeline',
  'hosting',
  'domain',
  'Stripe',
  'months',
  'weeks',
  'testing',
  'React',
  'login',
  'blog',
  'CMS',
  'SEO',
  'QA',
];

export interface DiffSegment {
  text: string;
  invented: boolean;
  term?: string;
}

export interface HallucinationDiffResult {
  segments: DiffSegment[];
  inventedTerms: string[];
  inventedCount: number;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function termAppearsInSource(term: string, sourceLower: string): boolean {
  const escaped = escapeRegExp(term.toLowerCase());
  const pattern = new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, 'i');
  return pattern.test(sourceLower);
}

/**
 * Scans Generic AI output for scope terms NOT explicitly mentioned in the raw
 * client input, producing safe split React segments without raw HTML injection.
 */
export function scanGenericHallucinations(
  genericOutput: string,
  rawClientInput: string
): HallucinationDiffResult {
  if (!genericOutput) {
    return { segments: [], inventedTerms: [], inventedCount: 0 };
  }

  const sourceLower = rawClientInput.toLowerCase();
  const missingFromSource = TRACKED_INVENTION_TERMS.filter(
    (term) => !termAppearsInSource(term, sourceLower)
  );

  if (missingFromSource.length === 0) {
    return {
      segments: [{ text: genericOutput, invented: false }],
      inventedTerms: [],
      inventedCount: 0,
    };
  }

  // Sort longest-first so multi-word phrases win over substrings
  const ordered = [...missingFromSource].sort((a, b) => b.length - a.length);
  const combinedRegex = new RegExp(
    `(?<![a-z0-9])(${ordered.map(escapeRegExp).join('|')})(?![a-z0-9])`,
    'gi'
  );

  const segments: DiffSegment[] = [];
  const uniqueInvented = new Set<string>();
  let lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = combinedRegex.exec(genericOutput)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        text: genericOutput.slice(lastIndex, match.index),
        invented: false,
      });
    }
    const matchedText = match[0];
    const canonical =
      ordered.find((t) => t.toLowerCase() === matchedText.toLowerCase()) ?? matchedText;
    uniqueInvented.add(canonical);
    segments.push({
      text: matchedText,
      invented: true,
      term: canonical,
    });
    lastIndex = match.index + matchedText.length;
  }

  if (lastIndex < genericOutput.length) {
    segments.push({
      text: genericOutput.slice(lastIndex),
      invented: false,
    });
  }

  return {
    segments,
    inventedTerms: Array.from(uniqueInvented),
    inventedCount: uniqueInvented.size,
  };
}

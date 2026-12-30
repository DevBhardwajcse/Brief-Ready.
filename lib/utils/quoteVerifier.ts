import type {
  AuditResponse,
  SourceMessage,
  VerifiedAmbiguity,
  VerifiedRequirement,
} from '../types/brief';

export interface NormalizedWithMap {
  normalized: string;
  originalIndexMap: number[];
}

function normalizeChar(ch: string): string {
  // Curly single quotes -> straight apostrophe
  if (ch === '\u2018' || ch === '\u2019' || ch === '\u201A' || ch === '\u201B') {
    return "'";
  }
  // Curly double quotes -> straight quote
  if (ch === '\u201C' || ch === '\u201D' || ch === '\u201E' || ch === '\u201F') {
    return '"';
  }
  // En/em/figure dashes -> standard hyphen
  if (ch === '\u2013' || ch === '\u2014' || ch === '\u2012' || ch === '\u2212') {
    return '-';
  }
  return ch.toLowerCase();
}

/**
 * Normalizes whitespace (collapsing consecutive whitespace to a single space),
 * normalizes curly quotes and en/em dashes, lowercases characters, and keeps
 * an integer index map back to exact original string offsets.
 */
export function normalizeWithOffsetMap(text: string): NormalizedWithMap {
  const chars: string[] = [];
  const originalIndexMap: number[] = [];
  let inWhitespace = true; // trims leading whitespace

  for (let i = 0; i < text.length; i++) {
    const raw = text[i];
    if (/\s/.test(raw)) {
      if (!inWhitespace) {
        chars.push(' ');
        originalIndexMap.push(i);
        inWhitespace = true;
      }
      continue;
    }
    inWhitespace = false;
    chars.push(normalizeChar(raw));
    originalIndexMap.push(i);
  }

  // Trim trailing single space
  if (chars.length > 0 && chars[chars.length - 1] === ' ') {
    chars.pop();
    originalIndexMap.pop();
  }

  return {
    normalized: chars.join(''),
    originalIndexMap,
  };
}

export interface QuoteMatchResult {
  verified: boolean;
  matchStart: number | null;
  matchEnd: number | null;
  matchedSource: SourceMessage | null;
}

export function matchQuoteAgainstSources(
  sourceQuote: string,
  initialNorm: NormalizedWithMap,
  followUpNorm: NormalizedWithMap,
  preferredSource?: SourceMessage
): QuoteMatchResult {
  const quoteNorm = normalizeWithOffsetMap(sourceQuote).normalized;
  if (quoteNorm.length < 2) {
    return { verified: false, matchStart: null, matchEnd: null, matchedSource: null };
  }

  const candidates: Array<{ source: SourceMessage; haystack: NormalizedWithMap }> =
    preferredSource === 'followup'
      ? [
          { source: 'followup', haystack: followUpNorm },
          { source: 'initial', haystack: initialNorm },
        ]
      : [
          { source: 'initial', haystack: initialNorm },
          { source: 'followup', haystack: followUpNorm },
        ];

  for (const { source, haystack } of candidates) {
    if (!haystack.normalized) continue;
    const idx = haystack.normalized.indexOf(quoteNorm);
    if (idx !== -1) {
      const startOrig = haystack.originalIndexMap[idx];
      const endOrig = haystack.originalIndexMap[idx + quoteNorm.length - 1] + 1;
      return {
        verified: true,
        matchStart: startOrig,
        matchEnd: endOrig,
        matchedSource: source,
      };
    }
  }

  return { verified: false, matchStart: null, matchEnd: null, matchedSource: null };
}

export function verifyAuditQuotes(
  audit: AuditResponse,
  initialText: string,
  followUpText: string = ''
): {
  confirmedRequirements: VerifiedRequirement[];
  unclearWording: VerifiedAmbiguity[];
} {
  const initialNorm = normalizeWithOffsetMap(initialText);
  const followUpNorm = normalizeWithOffsetMap(followUpText);

  const confirmedRequirements: VerifiedRequirement[] = audit.confirmed_requirements.map(
    (item) => {
      const match = matchQuoteAgainstSources(
        item.source_quote,
        initialNorm,
        followUpNorm,
        item.source_message
      );
      return {
        ...item,
        source_message: match.matchedSource ?? item.source_message,
        verified: match.verified,
        matchStart: match.matchStart,
        matchEnd: match.matchEnd,
        matchedSource: match.matchedSource,
      };
    }
  );

  const unclearWording: VerifiedAmbiguity[] = audit.unclear_wording.map((item) => {
    const match = matchQuoteAgainstSources(item.source_quote, initialNorm, followUpNorm);
    return {
      ...item,
      verified: match.verified,
      matchStart: match.matchStart,
      matchEnd: match.matchEnd,
      matchedSource: match.matchedSource,
    };
  });

  return { confirmedRequirements, unclearWording };
}

/**
 * After local PII rehydration, re-resolve character offsets against the restored
 * original raw strings so Evidence Inspector highlight spans align pixel-precisely.
 */
export function recomputeOffsetsAfterRehydration(
  confirmedRequirements: VerifiedRequirement[],
  unclearWording: VerifiedAmbiguity[],
  originalInitialText: string,
  originalFollowUpText: string = ''
): {
  confirmedRequirements: VerifiedRequirement[];
  unclearWording: VerifiedAmbiguity[];
} {
  const initialNorm = normalizeWithOffsetMap(originalInitialText);
  const followUpNorm = normalizeWithOffsetMap(originalFollowUpText);

  return {
    confirmedRequirements: confirmedRequirements.map((item) => {
      if (item.manuallyAdded) return item;
      const match = matchQuoteAgainstSources(
        item.source_quote,
        initialNorm,
        followUpNorm,
        item.source_message
      );
      return {
        ...item,
        verified: item.verified && match.verified,
        matchStart: item.verified && match.verified ? match.matchStart : null,
        matchEnd: item.verified && match.verified ? match.matchEnd : null,
        matchedSource: item.verified && match.verified ? match.matchedSource : null,
      };
    }),
    unclearWording: unclearWording.map((item) => {
      const match = matchQuoteAgainstSources(
        item.source_quote,
        initialNorm,
        followUpNorm,
        item.matchedSource ?? undefined
      );
      return {
        ...item,
        verified: item.verified && match.verified,
        matchStart: item.verified && match.verified ? match.matchStart : null,
        matchEnd: item.verified && match.verified ? match.matchEnd : null,
        matchedSource: item.verified && match.verified ? match.matchedSource : null,
      };
    }),
  };
}

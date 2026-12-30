import type {
  PrivacyEntityKind,
  PrivacyMaskEntry,
  PrivacyMaskReport,
  AuditedBriefState,
} from '../types/brief';

interface PatternRule {
  kind: PrivacyEntityKind;
  regex: RegExp;
}

/**
 * Ordered from highest specificity / overlap priority to lowest:
 * Secrets -> URLs -> Emails -> Phones -> Currency amounts.
 */
const PII_RULES: readonly PatternRule[] = [
  {
    kind: 'SECRET',
    regex: /\b(?:sk-[A-Za-z0-9_-]{16,}|AIza[0-9A-Za-z_-]{20,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{12,})\b/g,
  },
  {
    kind: 'URL',
    regex: /\b(?:https?:\/\/[^\s)>,;"']+|www\.[^\s)>,;"']+)\b/gi,
  },
  {
    kind: 'EMAIL',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  {
    kind: 'PHONE',
    regex: /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?)?\d{3,5}[\s.-]?\d{3,5}(?:[\s.-]?\d{2,4})?\b/g,
  },
  {
    kind: 'AMOUNT',
    regex: /(?:(?:\$|€|£|₹)\s?\d{1,3}(?:[,\s]\d{2,3})*(?:\.\d{1,2})?(?:\s?[kKmM])?\b|\b(?:USD|EUR|GBP|INR|Rs\.?|AED)\s?\d{1,3}(?:[,\s]\d{2,3})*(?:\.\d{1,2})?(?:\s?[kKmM])?\b)/g,
  },
];

function isValidPhoneMatch(match: string): boolean {
  const digits = match.replace(/\D/g, '');
  // Require at least 10 digits and exclude pure dates/years
  if (digits.length < 10 || digits.length > 15) return false;
  return true;
}

export function scrubPiiLocally(
  initialText: string,
  followUpText: string = ''
): { report: PrivacyMaskReport; tokenMap: Map<string, string> } {
  const tokenMap = new Map<string, string>();
  const reverseMap = new Map<string, string>();
  const entries: PrivacyMaskEntry[] = [];
  const countsByKind: Record<PrivacyEntityKind, number> = {
    EMAIL: 0,
    PHONE: 0,
    URL: 0,
    AMOUNT: 0,
    SECRET: 0,
  };

  function getOrCreateToken(kind: PrivacyEntityKind, rawValue: string): string {
    const cleaned = rawValue.trim();
    const existing = reverseMap.get(cleaned);
    if (existing) return existing;

    countsByKind[kind] += 1;
    const token = `[${kind}_${countsByKind[kind]}]`;
    tokenMap.set(token, cleaned);
    reverseMap.set(cleaned, token);
    entries.push({ token, kind, original: cleaned });
    return token;
  }

  function applyRules(text: string): string {
    let result = text;
    for (const rule of PII_RULES) {
      rule.regex.lastIndex = 0;
      result = result.replace(rule.regex, (match) => {
        // Avoid double-wrapping already tokenized placeholders
        if (/^\[(?:EMAIL|PHONE|URL|AMOUNT|SECRET)_\d+\]$/.test(match)) {
          return match;
        }
        if (rule.kind === 'PHONE' && !isValidPhoneMatch(match)) {
          return match;
        }
        return getOrCreateToken(rule.kind, match);
      });
    }
    return result;
  }

  const scrubbedInitial = applyRules(initialText);
  const scrubbedFollowUp = followUpText ? applyRules(followUpText) : '';

  return {
    report: {
      scrubbedInitial,
      scrubbedFollowUp,
      entries,
      countsByKind,
      totalMasked: entries.length,
    },
    tokenMap,
  };
}

export function rehydrateText(text: string, tokenMap: ReadonlyMap<string, string>): string {
  if (!text || tokenMap.size === 0) return text;
  let output = text;
  // Sort tokens by descending length to avoid prefix collisions (e.g. [EMAIL_1] vs [EMAIL_10])
  const keys = Array.from(tokenMap.keys()).sort((a, b) => b.length - a.length);
  for (const token of keys) {
    const original = tokenMap.get(token);
    if (original !== undefined && output.includes(token)) {
      output = output.split(token).join(original);
    }
  }
  return output;
}

export function rehydrateAuditState(
  audit: AuditedBriefState,
  tokenMap: ReadonlyMap<string, string>
): AuditedBriefState {
  if (tokenMap.size === 0) return audit;
  const r = (s: string) => rehydrateText(s, tokenMap);

  return {
    ...audit,
    projectSummary: r(audit.projectSummary),
    confirmedRequirements: audit.confirmedRequirements.map((item) => ({
      ...item,
      statement: r(item.statement),
      source_quote: r(item.source_quote),
    })),
    unclearWording: audit.unclearWording.map((item) => ({
      ...item,
      source_quote: r(item.source_quote),
      risk_reason: r(item.risk_reason),
      suggested_clarification: r(item.suggested_clarification),
    })),
    missingDecisions: audit.missingDecisions.map((item) => ({
      ...item,
      gap_title: r(item.gap_title),
      impact: r(item.impact),
    })),
    refusedAssumptions: audit.refusedAssumptions.map(r),
    deliverables: audit.deliverables.map((item) => ({
      ...item,
      title: r(item.title),
      definition_of_done: r(item.definition_of_done),
    })),
    clientQuestions: audit.clientQuestions.map((item) => ({
      ...item,
      question: r(item.question),
    })),
  };
}

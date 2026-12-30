import { z } from 'zod';

const PILLAR_ENUM = [
  'Pages',
  'Features',
  'Context',
  'Ownership',
  'Deadline',
  'DefinitionOfDone',
] as const;

export const BriefAuditJsonSchema = {
  type: 'object',
  properties: {
    project_summary: {
      type: 'string',
      description:
        '1 to 2 strictly factual sentences derived only from explicitly stated text. Explicitly note if the request is vague.',
    },
    confirmed_requirements: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          pillar: { type: 'string', enum: [...PILLAR_ENUM] },
          statement: { type: 'string' },
          source_quote: { type: 'string' },
          source_message: { type: 'string', enum: ['initial', 'followup'] },
        },
        required: ['id', 'pillar', 'statement', 'source_quote', 'source_message'],
      },
    },
    unclear_wording: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          source_quote: { type: 'string' },
          risk_reason: { type: 'string' },
          suggested_clarification: { type: 'string' },
        },
        required: ['id', 'source_quote', 'risk_reason', 'suggested_clarification'],
      },
    },
    missing_decisions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          pillar: { type: 'string', enum: [...PILLAR_ENUM] },
          gap_title: { type: 'string' },
          impact: { type: 'string' },
          severity: { type: 'string', enum: ['blocking', 'important'] },
        },
        required: ['id', 'pillar', 'gap_title', 'impact', 'severity'],
      },
    },
    refused_assumptions: {
      type: 'array',
      items: { type: 'string' },
    },
    deliverables: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          status: {
            type: 'string',
            enum: ['Confirmed', 'Needs Clarification', 'Blocked on Client'],
          },
          definition_of_done: { type: 'string' },
        },
        required: ['id', 'title', 'status', 'definition_of_done'],
      },
    },
    client_questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          question: { type: 'string' },
          priority: { type: 'string', enum: ['top5', 'extended'] },
          linked_pillar: { type: 'string', enum: [...PILLAR_ENUM] },
        },
        required: ['id', 'question', 'priority', 'linked_pillar'],
      },
    },
  },
  required: [
    'project_summary',
    'confirmed_requirements',
    'unclear_wording',
    'missing_decisions',
    'refused_assumptions',
    'deliverables',
    'client_questions',
  ],
} as const;

export const KickoffPillarZod = z.enum(PILLAR_ENUM);

export const BriefAuditZodSchema = z.object({
  project_summary: z.string().min(1),
  confirmed_requirements: z.array(
    z.object({
      id: z.string().min(1),
      pillar: KickoffPillarZod,
      statement: z.string().min(1),
      source_quote: z.string().min(1),
      source_message: z.enum(['initial', 'followup']),
    })
  ),
  unclear_wording: z.array(
    z.object({
      id: z.string().min(1),
      source_quote: z.string().min(1),
      risk_reason: z.string().min(1),
      suggested_clarification: z.string().min(1),
    })
  ),
  missing_decisions: z.array(
    z.object({
      id: z.string().min(1),
      pillar: KickoffPillarZod,
      gap_title: z.string().min(1),
      impact: z.string().min(1),
      severity: z.enum(['blocking', 'important']),
    })
  ),
  refused_assumptions: z.array(z.string().min(1)),
  deliverables: z.array(
    z.object({
      id: z.string().min(1),
      title: z.string().min(1),
      status: z.enum(['Confirmed', 'Needs Clarification', 'Blocked on Client']),
      definition_of_done: z.string(),
    })
  ),
  client_questions: z.array(
    z.object({
      id: z.string().min(1),
      question: z.string().min(1),
      priority: z.enum(['top5', 'extended']),
      linked_pillar: KickoffPillarZod,
    })
  ),
});

export type BriefAuditParsed = z.infer<typeof BriefAuditZodSchema>;

import type { Metadata } from 'next';
import { BriefReadyWorkspace } from '@/components/workspace/BriefReadyWorkspace';

export const metadata: Metadata = {
  title: 'Workspace — Brief-Ready',
  description:
    'Audit vague client requests into grounded, quote-verified project briefs with deliverable checklists and client clarification questions.',
};

export default function WorkspacePage() {
  return <BriefReadyWorkspace />;
}

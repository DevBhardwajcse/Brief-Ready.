import type { SavedDraft } from '../types/brief';

export const STORAGE_NAMESPACE = 'brief_ready_v1';
export const MAX_SAVED_DRAFTS = 10;

interface StorageEnvelope {
  version: 1;
  drafts: SavedDraft[];
}

export function loadDrafts(): SavedDraft[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_NAMESPACE);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<StorageEnvelope>;
    if (!parsed || !Array.isArray(parsed.drafts)) return [];
    return parsed.drafts.slice(0, MAX_SAVED_DRAFTS);
  } catch {
    return [];
  }
}

export function saveDraft(draft: SavedDraft): SavedDraft[] {
  if (typeof window === 'undefined') return [];
  try {
    const existing = loadDrafts().filter((d) => d.id !== draft.id);
    const updated = [draft, ...existing].slice(0, MAX_SAVED_DRAFTS);
    const envelope: StorageEnvelope = {
      version: 1,
      drafts: updated,
    };
    window.localStorage.setItem(STORAGE_NAMESPACE, JSON.stringify(envelope));
    return updated;
  } catch {
    return loadDrafts();
  }
}

export function deleteDraft(draftId: string): SavedDraft[] {
  if (typeof window === 'undefined') return [];
  try {
    const updated = loadDrafts().filter((d) => d.id !== draftId);
    const envelope: StorageEnvelope = {
      version: 1,
      drafts: updated,
    };
    window.localStorage.setItem(STORAGE_NAMESPACE, JSON.stringify(envelope));
    return updated;
  } catch {
    return [];
  }
}

export function purgeAllLocalData(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_NAMESPACE);
  } catch {
    // Ignore storage removal errors
  }
}

export function deriveDraftTitle(rawText: string, presetName?: string | null): string {
  if (presetName && presetName.trim().length > 0) return presetName;
  const cleaned = rawText.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Untitled Brief';
  return cleaned.length > 48 ? `${cleaned.slice(0, 48)}...` : cleaned;
}

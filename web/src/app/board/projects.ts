// Pure helpers for the New card project list: seed, filter, pick, add, remove.
import type { Project } from '../settings/schema.ts';
import { folderName } from './model.ts';

export type { Project };

// Narrow the list by name or path; empty query keeps every project.
export function filterProjects(list: Project[], query: string): Project[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  return list.filter((p) => p.name.toLowerCase().includes(q) || p.path.toLowerCase().includes(q));
}

// Fill projects from recent card folders the first time (F1.7): newest first,
// skip worktree cards, unique by path, at most 8, named like Add project.
export function seedProjects(
  cards: { card: { cwd: string | null; repo: string | null; statusAt: number } }[],
  limit = 8,
): Project[] {
  const sorted = [...cards].sort((a, b) => b.card.statusAt - a.card.statusAt);
  const out: Project[] = [];
  const seen = new Set<string>();
  for (const { card } of sorted) {
    if (card.repo || !card.cwd || seen.has(card.cwd)) continue;
    seen.add(card.cwd);
    out.push({ name: folderName(card.cwd) || card.cwd, path: card.cwd });
    if (out.length >= limit) break;
  }
  return out;
}

// Which project is highlighted when the picker opens (F1.9).
export function initialProject(list: Project[], lastPath: string): Project | undefined {
  if (!list.length) return undefined;
  return list.find((p) => p.path === lastPath) ?? list[0];
}

// lastProject after Create: a one-off folder does not change it (F1.10).
export function nextLastProject(current: string, chosenPath: string, oneOff: boolean): string {
  return oneOff ? current : chosenPath;
}

// Append a folder as a project, or return the existing row when the path is
// already saved (F2.2, F2.3).
export function addProject(list: Project[], path: string): { list: Project[]; chosen: Project } {
  const existing = list.find((p) => p.path === path);
  if (existing) return { list, chosen: existing };
  const chosen: Project = { name: folderName(path) || path, path };
  return { list: [...list, chosen], chosen };
}

export function removeProject(list: Project[], path: string): Project[] {
  return list.filter((p) => p.path !== path);
}

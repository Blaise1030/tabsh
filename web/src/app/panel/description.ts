// The Pull requests tab's Description | Files changed tabs (#403), as data: which
// tabs there are, the daemon path of a PR's description, and what the view says.
// Pure; `pr-description.tsx` draws them.

/** A PR view's tab: its description, or its changed files. */
export type PrTab = 'description' | 'files';

export const PR_TABS: readonly { value: PrTab; label: string }[] = [
  { value: 'description', label: 'Description' },
  { value: 'files', label: 'Files changed' },
];

/** Files changed until the user picks Description: the tab's view before #403. */
export const DEFAULT_PR_TAB: PrTab = 'files';

/** `GET /api/sessions/{id}/prs/description?url=<url>`, under the API client's `/api/sessions`. */
export const prDescriptionPath = (id: string, url: string): string =>
  `/${id}/prs/description?url=${encodeURIComponent(url)}`;

/** The daemon's answer: the URL it holds and the body `gh` reported. */
export type PrDescription = { url: string; body: string };

export const NO_DESCRIPTION = 'No description provided.';

/** A worktree card's Description tab when it holds no PR. */
export const NO_PR_YET = 'No pull request yet';

/** What a screen reader calls one PR's description. */
export const descriptionLabel = (pr: { number: number }): string => `Description of #${pr.number}`;

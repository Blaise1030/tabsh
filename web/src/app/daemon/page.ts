// This page: the board's (`/app/`) or the Factory's (`/app/factory/`, F14), as its HTML
// names it, and the href of a link to the other one (see parse.ts `pageLink`).
import { type PageKind, pageKindOf } from '../nav/page.ts';
import { pageLink } from './parse.ts';

export const PAGE: PageKind = pageKindOf(document.querySelector<HTMLMetaElement>('meta[name="tabsh-page"]')?.content);

export const linkTo = (to: PageKind): string => pageLink(to, location);

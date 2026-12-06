// New card's way in, kept out of the first page load: the dialog's code
// (`new-card.tsx`) loads the first time a card is made or edited. Once it is
// on the page it takes over these hooks and opens at once.
import type { JSX } from '@solidjs/web';
import { later } from '../kit/later.tsx';
import type { Session } from '../sessions/store.ts';
import { setEditCard } from './card-menu.ts';
import type { Status } from './model.ts';
import { setNewCard } from './view.tsx';

const dialog = () => import('./new-card.tsx');
const View = later(() => dialog().then((m) => m.NewCard));

function withDialog(open: (m: Awaited<ReturnType<typeof dialog>>) => void): void {
  View.ready().then(dialog).then(open, console.error);
}

// Mounted by `ui/app.tsx`.
export function NewCard(): JSX.Element {
  setNewCard((status: Status) => withDialog((m) => m.openNewCard(status)));
  setEditCard((s: Session) => withDialog((m) => m.openEditCard(s)));
  return <View />;
}

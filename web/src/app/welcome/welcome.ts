// The tour's way in, kept out of the first page load: the dialog's code
// (`view.tsx`) loads when the tour first opens, so a returning user never
// fetches it.
import { gateMode } from '../daemon/client.ts';
import { later } from '../kit/later.tsx';
import { current } from '../settings/settings.ts';
import { welcomeFromQuery } from './steps.ts';

const view = () => import('./view.tsx');

// Mounted by `ui/app.tsx`; nothing until the tour first opens.
export const Welcome = later(() => view().then((m) => m.Welcome));

// Opens the tour on its first screen; held off while the gate is up — the
// connection comes first.
export function showWelcome(): void {
  if (gateMode() !== null) return;
  Welcome.ready()
    .then(view)
    .then((m) => m.showWelcome(), console.error);
}

// Drops `welcome` from the address so the trigger fires once per link, and
// the router's later rewrite does not keep it.
function takeWelcomeQuery(): boolean {
  const params = new URLSearchParams(location.search);
  if (!welcomeFromQuery(params)) return false;
  params.delete('welcome');
  const search = params.toString();
  history.replaceState(null, '', location.pathname + (search ? `?${search}` : '') + location.hash);
  return true;
}

// Called once the daemon has answered and the settings are in: the tour is
// for someone tabsh hasn't met yet, and for a `?welcome=1` link.
export function initWelcome(): void {
  const asked = takeWelcomeQuery();
  if (asked || !current.saved.welcomeSeen) showWelcome();
}

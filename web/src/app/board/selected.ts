// The card a board row or card stands for is the open one: the drawer shows
// it beside the board. With the drawer closed none is, even the last active.
export function isOpenCard(id: string, active: { id: string } | null, drawer: boolean): boolean {
  return drawer && active?.id === id;
}

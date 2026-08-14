const screens = new Set(['title', 'mode', 'match', 'result', 'help']);

export function createScreenController(actions = {}) {
  let current = 'title';
  const show = (screen) => {
    if (!screens.has(screen)) throw new Error(`Unknown screen: ${screen}`);
    current = screen;
  };
  return {
    screen: () => current,
    show,
    startSolo() { show('match'); actions.onStartSolo?.(); },
    openHelp() { show('help'); actions.onOpenHelp?.(); },
    returnMenu() { show('title'); actions.onReturnMenu?.(); },
    replay() { show('match'); actions.onReplay?.(); }
  };
}

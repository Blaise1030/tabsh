import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { missingEmbeddedAssets, selectE2e } from './select-e2e.mjs';

test('selects the changed feature and always includes smoke', () => {
  assert.deepEqual(selectE2e(['web/src/app/board/model.ts']), {
    mode: 'selected',
    specs: ['e2e/board-motion.spec.ts', 'e2e/board.spec.ts', 'e2e/dialogs.spec.ts', 'e2e/kit.spec.ts', 'e2e/navigation.spec.ts', 'e2e/providers.spec.ts', 'e2e/smoke.spec.ts', 'e2e/tabs.spec.ts'],
  });
});

test('combines feature selections without duplicates', () => {
  assert.deepEqual(selectE2e(['web/src/app/board/model.ts', 'web/src/app/palette/pages.ts']), {
    mode: 'selected',
    specs: [
      'e2e/board-motion.spec.ts', 'e2e/board.spec.ts', 'e2e/dialogs.spec.ts', 'e2e/kit.spec.ts', 'e2e/navigation.spec.ts',
      'e2e/palette.spec.ts', 'e2e/providers.spec.ts', 'e2e/smoke.spec.ts',
      'e2e/tab-groups.spec.ts', 'e2e/tabs.spec.ts', 'e2e/tooltips.spec.ts',
      'e2e/typing-sound.spec.ts', 'e2e/welcome.spec.ts',
    ],
  });
});

test('chat changes run the chat specs, the long-thread measure included', () => {
  for (const path of ['web/src/app/chat/markdown.ts', 'src/chat/routes.rs']) {
    assert.deepEqual(selectE2e([path]), {
      mode: 'selected',
      specs: ['e2e/chat-long-thread.spec.ts', 'e2e/chat-resume.spec.ts', 'e2e/chat-ui.spec.ts', 'e2e/kit.spec.ts', 'e2e/smoke.spec.ts'],
    });
  }
});

test('remote changes run the remote spec', () => {
  for (const path of ['src/remote/listen.rs', 'web/src/app/remote/view.ts']) {
    assert.deepEqual(selectE2e([path]), {
      mode: 'selected',
      specs: ['e2e/remote.spec.ts', 'e2e/smoke.spec.ts'],
    });
  }
});

test('chat changes, daemon or web, run the chat specs, the resume one included', () => {
  for (const path of ['src/chat/routes.rs', 'web/src/app/chat/client.ts']) {
    assert.deepEqual(selectE2e([path]), {
      mode: 'selected',
      specs: ['e2e/chat-long-thread.spec.ts', 'e2e/chat-resume.spec.ts', 'e2e/chat-ui.spec.ts', 'e2e/kit.spec.ts', 'e2e/smoke.spec.ts'],
    });
  }
});

test('the guard gates every request, so a change to it runs the full suite', () => {
  assert.deepEqual(selectE2e(['src/web/guard.rs']), { mode: 'full', specs: [] });
});

test('explorer changes include file-opening flows', () => {
  const result = selectE2e(['web/src/app/explorer/view.ts']);
  assert.equal(result.mode, 'selected');
  assert.ok(result.specs.includes('e2e/editor-comments.spec.ts'));
  assert.ok(result.specs.includes('e2e/pane.spec.ts'));
  // The explorer is a panel tab: its on and off screen, and its phone layout, run through the panel.
  assert.ok(result.specs.includes('e2e/panel.spec.ts'));
  assert.ok(result.specs.includes('e2e/touch.spec.ts'));
});

test('panel changes run the panel, the terminals, the files and the explorer it holds and its phone layout', () => {
  assert.deepEqual(selectE2e(['web/src/app/panel/model.ts']), {
    mode: 'selected',
    specs: [
      'e2e/editor-comments.spec.ts', 'e2e/explorer-actions.spec.ts', 'e2e/explorer-chrome.spec.ts',
      'e2e/explorer-follow.spec.ts', 'e2e/explorer-live.spec.ts', 'e2e/explorer-search.spec.ts',
      'e2e/explorer.spec.ts', 'e2e/kit.spec.ts', 'e2e/navigation.spec.ts', 'e2e/pane.spec.ts',
      'e2e/panel.spec.ts', 'e2e/side-terminals.spec.ts', 'e2e/smoke.spec.ts', 'e2e/tabs.spec.ts',
      'e2e/touch.spec.ts',
    ],
  });
});

test('a changed spec runs itself', () => {
  assert.deepEqual(selectE2e(['web/e2e/editor-comments.spec.ts']), {
    mode: 'selected',
    specs: ['e2e/editor-comments.spec.ts', 'e2e/smoke.spec.ts'],
  });
});

test('docs and landing-only changes run smoke', () => {
  assert.deepEqual(selectE2e(['README.md', 'web/src/pages/index.astro', 'web/src/pages/docs.astro', 'web/src/layouts/Site.astro']), {
    mode: 'selected',
    specs: ['e2e/smoke.spec.ts'],
  });
});

test('release metadata alone runs smoke in CI; release workflow runs full e2e', () => {
  assert.deepEqual(selectE2e(['package.json', 'Cargo.toml', 'Cargo.lock', 'CHANGELOG.md']), {
    mode: 'selected',
    specs: ['e2e/smoke.spec.ts'],
  });
  assert.deepEqual(selectE2e(['Cargo.toml']), { mode: 'full', specs: [] });
  assert.deepEqual(selectE2e(['package.json', 'Cargo.toml', 'src/main.rs']), { mode: 'full', specs: [] });
});

test('shared app changes run the full suite', () => {
  assert.deepEqual(selectE2e(['web/src/app/main.ts']), { mode: 'full', specs: [] });
  assert.deepEqual(selectE2e(['web/src/app/nav/router.ts']), { mode: 'full', specs: [] });
  assert.deepEqual(selectE2e(['web/e2e/fixture.ts']), { mode: 'full', specs: [] });
});

test('unknown changes and empty diffs run the full suite', () => {
  assert.deepEqual(selectE2e(['src/new-feature.rs']), { mode: 'full', specs: [] });
  assert.deepEqual(selectE2e([]), { mode: 'full', specs: [] });
});

test('every mapped spec exists', () => {
  const sources = [
    'web/src/app/board/model.ts', 'src/board/mod.rs',
    'web/src/app/explorer/view.ts', 'src/files/tree.rs',
    'web/src/app/files/pane.ts', 'src/upload.rs',
    'web/src/app/palette/palette.ts', 'web/src/app/sound/typing.ts',
    'src/remote/listen.rs', 'web/src/app/remote/view.ts',
    'web/src/app/chat/client.ts', 'src/chat/routes.rs', 'web/src/app/panel/panel.tsx',
  ];
  const root = fileURLToPath(new URL('../../', import.meta.url));
  for (const source of sources) {
    const result = selectE2e([source]);
    assert.equal(result.mode, 'selected');
    for (const spec of result.specs) {
      assert.ok(existsSync(path.join(root, 'web', spec)), `${source} maps to missing ${spec}`);
    }
  }
});

test('generated app assets do not broaden a mapped source change', () => {
  assert.deepEqual(selectE2e(['web/src/app/board/model.ts', 'src/app.html', 'src/app-assets/main.hash.js']), {
    mode: 'selected',
    specs: ['e2e/board-motion.spec.ts', 'e2e/board.spec.ts', 'e2e/dialogs.spec.ts', 'e2e/kit.spec.ts', 'e2e/navigation.spec.ts', 'e2e/providers.spec.ts', 'e2e/smoke.spec.ts', 'e2e/tabs.spec.ts'],
  });
  assert.deepEqual(selectE2e(['src/app.html']), { mode: 'full', specs: [] });
  assert.deepEqual(selectE2e(['README.md', 'src/app.html']), { mode: 'full', specs: [] });
});

test('app source changes need an updated embedded bundle for meaningful e2e', () => {
  assert.equal(missingEmbeddedAssets(['web/src/app/board/model.ts']), true);
  assert.equal(missingEmbeddedAssets(['web/src/pages/app/index.astro']), true);
  assert.equal(missingEmbeddedAssets(['web/src/styles/app.css']), true);
  assert.equal(missingEmbeddedAssets(['web/src/app/board/model.ts', 'src/app-assets/main.hash.js']), false);
  assert.equal(missingEmbeddedAssets(['web/src/app/board/model.test.ts']), false);
  assert.equal(missingEmbeddedAssets(['src/board/mod.rs']), false);
});

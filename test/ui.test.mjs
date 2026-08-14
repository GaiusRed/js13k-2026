import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createScreenController } from '../src/ui.js';

test('opens the mode lobby from the title screen', () => {
  const controller = createScreenController();
  controller.show('mode');
  assert.equal(controller.screen(), 'mode');
});

test('starts solo play from the mode lobby', () => {
  let starts = 0;
  const controller = createScreenController({ onStartSolo: () => { starts += 1; } });
  controller.show('mode');
  controller.startSolo();
  assert.equal(controller.screen(), 'match');
  assert.equal(starts, 1);
});

test('returns to the title screen from the result screen', () => {
  let returned = 0;
  const controller = createScreenController({ onReturnMenu: () => { returned += 1; } });
  controller.show('result');
  controller.returnMenu();
  assert.equal(controller.screen(), 'title');
  assert.equal(returned, 1);
});

test('removes inactive screens from the layout', () => {
  const stylesheet = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
  assert.match(stylesheet, /\[hidden\]\s*\{\s*display\s*:\s*none\s*!important\s*\}/);
});

test('keeps the result dialog inside the match screen', () => {
  const markup = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(markup, /data-screen="match"[\s\S]*data-result-dialog/);
  assert.match(markup, /data-result-dialog[^>]*hidden/);
});

test('preserves result-dialog line breaks', () => {
  const stylesheet = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
  assert.match(stylesheet, /\[data-result-summary\]\{white-space:pre-line\}/);
});

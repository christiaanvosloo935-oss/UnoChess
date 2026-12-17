import { expect, test, type Page } from '@playwright/test';

const sq = (name: string) => (Number(name[1]) - 1) * 8 + (name.charCodeAt(0) - 97);
const square = (page: Page, name: string) => page.getByTestId(`sq-${sq(name)}`);
const status = (page: Page) => page.getByTestId('status');

async function start(browser: import('@playwright/test').Browser) {
  const alice = await (await browser.newContext()).newPage();
  await alice.goto('/');
  await alice.getByTestId('nickname').fill('Alice');
  await alice.getByTestId('new-game').click();
  const link = await alice.getByTestId('copy-link').inputValue();
  const bob = await (await browser.newContext()).newPage();
  await bob.goto(link);
  await bob.getByTestId('nickname').fill('Bob');
  await bob.getByTestId('join-game').click();
  await expect(status(alice)).toHaveText('Your turn: play a card');
  return { alice, bob };
}

test('your-turn signal, last-move highlight and unread chat', async ({ browser }) => {
  const { alice, bob } = await start(browser);
  await expect(alice).toHaveTitle(/Your turn/);
  await expect(bob).toHaveTitle('IsaChess');

  // Bob is on the Cards tab, so Alice's message shows up as an unread count on the Chat tab.
  await bob.getByTestId('tab-cards').click();
  await alice.getByTestId('chat-input').fill('good luck');
  await alice.getByTestId('chat-send').click();
  await expect(bob.getByTestId('chat-unread')).toHaveText('1');
  await bob.getByTestId('tab-chat').click();
  await expect(bob.getByTestId('chat-unread')).toHaveCount(0);

  // Alice plays e2-e4: both screens mark e2 and e4, and the tab title tells Bob it is his turn.
  await alice.locator('[data-testid=hand] button', { hasText: 'moves' }).first().click();
  await square(alice, 'e2').click();
  await square(alice, 'e4').click();
  await alice.getByTestId('done-moving').click();
  await expect(status(bob)).toHaveText('Your turn: play a card');
  await expect(bob).toHaveTitle(/Your turn/);
  await expect(alice).toHaveTitle('IsaChess');
  for (const page of [alice, bob]) {
    await expect(square(page, 'e2')).toHaveClass(/\blast\b/);
    await expect(square(page, 'e4')).toHaveClass(/\blast\b/);
    await expect(square(page, 'd2')).not.toHaveClass(/\blast\b/);
  }

  // Every card Bob holds does something right now, so none is captioned "no effect"
  // (the caption and its confirmation are covered by the unit tests: nothing here has been captured yet).
  await expect(bob.locator('[data-testid=hand] button', { hasText: 'no effect' })).toHaveCount(0);
});

test('resigning asks first, and the game-over box can be put aside to look at the board', async ({ browser }) => {
  const { alice, bob } = await start(browser);
  await alice.getByRole('button', { name: 'Resign' }).click();
  await expect(alice.getByRole('dialog', { name: 'Resign this game?' })).toBeVisible();
  await alice.getByTestId('confirm-no').click();
  await expect(status(alice)).toHaveText('Your turn: play a card');

  await alice.getByRole('button', { name: 'Resign' }).click();
  await alice.getByTestId('confirm-yes').click();
  await expect(alice.getByTestId('result')).toHaveText('Bob wins');
  await expect(bob.getByTestId('result')).toHaveText('You win!');
  await expect(alice.getByTestId('skull-fx')).toBeVisible();

  await alice.getByTestId('show-board').click();
  await expect(alice.getByTestId('result')).toHaveCount(0);
  await expect(alice.getByTestId('gameover-bar')).toBeVisible();
  await expect(square(alice, 'e2')).toBeVisible();
  await alice.getByTestId('show-result').click();
  await expect(alice.getByTestId('result')).toBeVisible();
});

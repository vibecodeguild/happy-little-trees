import { test, expect } from '@playwright/test';
import { paintStroke } from './helpers.js';
import { getSeedPaintings, wilsonScore } from '../../src/core/community.js';

test.describe('Hot or Not + leaderboard', () => {
  test('thumbs up records the vote, reveals the tally, and advances', async ({ page }) => {
    await page.goto('/#judge');
    const firstCard = page.getByTestId('judge-card');
    await expect(firstCard).toBeVisible();
    const entryId = await firstCard.getAttribute('data-entry-id');

    await expect(page.getByTestId('judge-tally')).toBeHidden(); // no bias before voting
    await page.getByTestId('judge-up').click();
    await expect(page.getByTestId('judge-tally')).toBeVisible();

    // advances to a different painting
    await expect(page.getByTestId('judge-card')).not.toHaveAttribute('data-entry-id', entryId);

    // vote persisted
    const votes = await page.evaluate(() => window.HLT.store.allVotes());
    expect(votes[entryId]).toBe(1);
  });

  test('votes cannot be cast twice on the same painting', async ({ page }) => {
    await page.goto('/#judge');
    const entryId = await page.getByTestId('judge-card').getAttribute('data-entry-id');
    await page.getByTestId('judge-down').click();
    await expect(page.getByTestId('judge-card')).not.toHaveAttribute('data-entry-id', entryId);

    // Reload: the already-judged painting shows disabled buttons at the end of the queue.
    const result = await page.evaluate((id) => window.HLT.store.setVote(id, 1), entryId);
    expect(result).toBe(false);
    const votes = await page.evaluate(() => window.HLT.store.allVotes());
    expect(votes[entryId]).toBe(-1); // still the original vote
  });

  test('my vote shows up in the leaderboard counts', async ({ page }) => {
    await page.goto('/#judge');
    const entryId = await page.getByTestId('judge-card').getAttribute('data-entry-id');
    await page.getByTestId('judge-up').click();

    const seed = getSeedPaintings().find((s) => s.id === entryId);
    await page.getByTestId('nav-leaderboard').click();
    const row = page.locator(`[data-entry-id="${entryId}"]`);
    await expect(row.getByTestId('lb-up')).toHaveText(String(seed.up + 1));
    await expect(row.getByTestId('lb-down')).toHaveText(String(seed.down));
  });

  test('leaderboard ranks by wilson score with medals on top', async ({ page }) => {
    await page.goto('/#leaderboard');
    const rows = page.getByTestId('lb-row');
    const count = await rows.count();
    expect(count).toBeGreaterThanOrEqual(6);
    await expect(rows.first().locator('.rank')).toHaveText('🥇');

    // Verify displayed order matches the wilson ranking of displayed counts.
    const displayed = await page.evaluate(() =>
      [...document.querySelectorAll('[data-testid="lb-row"]')].map((r) => ({
        up: parseInt(r.querySelector('[data-testid="lb-up"]').textContent, 10),
        down: parseInt(r.querySelector('[data-testid="lb-down"]').textContent, 10),
      }))
    );
    for (let i = 1; i < displayed.length; i++) {
      const prev = wilsonScore(displayed[i - 1].up, displayed[i - 1].down);
      const cur = wilsonScore(displayed[i].up, displayed[i].down);
      expect(prev).toBeGreaterThanOrEqual(cur);
    }
  });

  test('submitting my painting puts it in the community and the judging queue', async ({ page }) => {
    await page.goto('/');
    await paintStroke(page);
    await page.getByTestId('title-input').fill('Contest Entry');
    await page.getByTestId('btn-save').click();

    await page.getByTestId('nav-gallery').click();
    await page.getByTestId('card-submit').click();
    await page.getByTestId('submit-artist').fill('The Challenger');
    await page.getByTestId('submit-confirm').click();

    // On the leaderboard, marked as mine.
    await page.getByTestId('nav-leaderboard').click();
    const myRow = page.locator('.lb-mine');
    await expect(myRow).toBeVisible();
    await expect(myRow).toContainText('Contest Entry');
    await expect(myRow).toContainText('The Challenger (you!)');

    // And in the Hot-or-Not queue (unvoted paintings come first).
    await page.getByTestId('nav-judge').click();
    await expect(page.getByTestId('judge-title')).toBeVisible();
    const queueHasMine = await page.evaluate(async () => {
      const { communityPool } = await import('/src/core/community.js');
      return communityPool(window.HLT.store).some((e) => e.title === 'Contest Entry');
    });
    expect(queueHasMine).toBe(true);
  });

  test('judging every painting reaches the friendly end screen', async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto('/#judge');
    const total = getSeedPaintings().length;
    for (let i = 0; i < total; i++) {
      await expect(page.getByTestId('judge-card')).toBeVisible();
      await page.getByTestId(i % 2 ? 'judge-down' : 'judge-up').click();
    }
    await expect(page.getByTestId('judge-done')).toBeVisible();
    await page.getByTestId('judge-restart').click();
    await expect(page.getByTestId('judge-card')).toBeVisible();
    // Already-voted card: buttons disabled, tally shown.
    await expect(page.getByTestId('judge-up')).toBeDisabled();
    await expect(page.getByTestId('judge-tally')).toBeVisible();
  });
});

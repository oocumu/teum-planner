/* global localStorage, window */
import { test, expect } from '@playwright/test';

const events = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('teum.events') ?? '[]'));

test('examples variant는 예시 칩을 보여 주고 클릭 이벤트를 기록한다', async ({ page }) => {
  await page.goto('/?uid=ab-user&variant=examples');
  const chips = page.locator('.chip');
  await expect(chips).toHaveCount(3);
  await chips.nth(1).click();
  await expect(page.locator('.card').first()).toBeVisible();
  const names = (await events(page)).map((e) => e.event);
  expect(names).toEqual(['exposure', 'example_click', 'plan_submit', 'plan_result']);
  expect((await events(page))[0].experiments.onboarding_examples).toBe('examples');
});

test('control variant에는 예시 칩이 없다', async ({ page }) => {
  await page.goto('/?uid=ab-user&variant=control');
  await expect(page.locator('#examples')).toBeHidden();
});

test('같은 사용자는 새로고침해도 같은 variant를 받는다', async ({ page }) => {
  await page.goto('/?uid=consistent-user-42');
  const first = await page.evaluate(() => window.teum.variant);
  await page.reload();
  expect(await page.evaluate(() => window.teum.variant)).toBe(first);
});

test('override로 플래그를 켜면 반복 일정이 펼쳐진다', async ({ page }) => {
  await page.goto('/?uid=e2e-user&ff=habit_parsing:on&debug=1');
  await expect(page.locator('#debug')).toContainText('"habit_parsing": true');
  await page.fill('#input', '매일 운동 30분');
  await page.click('button[type=submit]');
  await expect(page.locator('.card', { hasText: '운동' }).first()).toContainText('반복');
});

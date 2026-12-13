import { test, expect } from '@playwright/test';

const EXPECTED = Number(process.env.E2E_EXPECT_CARDS ?? 3);

test('자유 입력을 정리하면 날짜별 일정 카드가 나온다', async ({ page }) => {
  await page.goto('/?uid=e2e-user');
  await page.fill('#input', '내일 3시 팀플 회의, 금요일까지 OSS 과제 2시간, 운동 좀 해야 함');
  await page.click('button[type=submit]');
  await expect(page.locator('.card')).toHaveCount(EXPECTED);
  await expect(page.locator('#status')).toContainText(`${EXPECTED}개 배치`);
  await expect(page.locator('.card', { hasText: '팀플 회의' })).toContainText('약속');
});

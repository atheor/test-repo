import { test, expect } from '@playwright/test';
import { OrderDetailPage } from '../pages/OrderDetailPage';

test.describe('Create password reset functionality', () => {
  test('rejects a refund over the settled amount', async ({ page }) => {
    const order = new OrderDetailPage(page);
    await order.goto('ORD-1001');
    await order.requestRefund(9999);
    await expect(order.errorBanner).toBeVisible();
  });
});

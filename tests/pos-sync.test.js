const { test, expect } = require('@playwright/test');

test('product tombstone persists across pages', async ({ browser }) => {
  const page = await browser.newPage();
  await page.goto('http://localhost:8080/admin.html');

  // Add a transient product to local DB
  await page.evaluate(() => {
    const db = getDB();
    db.products = db.products || [];
    db.products.push({ id: 'test-prod', sku: 'TP001', name: 'Test Product', stock: 5, updatedAt: new Date().toISOString() });
    saveDB(db);
  });

  // Delete it using app logic (should add tombstone)
  await page.evaluate(() => {
    deleteProductById('test-prod');
  });

  // Confirm tombstone written
  const deletedLocally = await page.evaluate(() => (getDB().deletedProductIds || []).includes('test-prod'));
  expect(deletedLocally).toBeTruthy();

  // Open POS page and ensure product is not present
  const page2 = await browser.newPage();
  await page2.goto('http://localhost:8080/pos.html');
  const existsOnPos = await page2.evaluate(() => !!(getDB().products || []).find(p => p.id === 'test-prod'));
  expect(existsOnPos).toBeFalsy();
});

import { test, expect } from '@playwright/test';

test.describe('Project Lifecycle', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('should show welcome hero when no projects exist', async ({ page }) => {
    await page.goto('/');
    const welcomeHero = page.locator('#welcomeHero');
    await expect(welcomeHero).toBeVisible();
  });

  test('should create a new API Green Score project and redirect to audit', async ({ page }) => {
    await page.goto('/projects/new');

    await page.fill('#name', 'Test Project');
    await page.fill('#description', 'A test project for e2e');
    await page.selectOption('#evaluationType', 'apigreenscore');
    await page.click('button[type="submit"]');

    // Should redirect directly to audit page
    await expect(page).toHaveURL(/\/audit-apigreenscore\?projectId=/);
  });

  test('should create a new EROOM project and redirect to audit', async ({ page }) => {
    await page.goto('/projects/new');

    await page.fill('#name', 'EROOM Project');
    await page.fill('#description', 'An EROOM test project');
    await page.selectOption('#evaluationType', 'eroom');
    await page.click('button[type="submit"]');

    // Should redirect directly to EROOM audit page
    await expect(page).toHaveURL(/\/audit-eroom\?projectId=/);
  });

  test('should display project on dashboard after creation', async ({ page }) => {
    // Create a project
    await page.goto('/projects/new');
    await page.fill('#name', 'Dashboard Test');
    await page.fill('#description', 'Visible on dashboard');
    await page.selectOption('#evaluationType', 'apigreenscore');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/audit-apigreenscore\?projectId=/);

    // Go to dashboard
    await page.goto('/');

    // Project should appear in the grid
    const projectCard = page.locator('#projectsGrid').getByText('Dashboard Test');
    await expect(projectCard).toBeVisible();
  });

  test('should navigate to project view from dashboard', async ({ page }) => {
    // Create a project
    await page.goto('/projects/new');
    await page.fill('#name', 'View Test');
    await page.fill('#description', 'Click to view');
    await page.selectOption('#evaluationType', 'apigreenscore');
    await page.click('button[type="submit"]');

    // Go to dashboard and click project card
    await page.goto('/');
    const projectLink = page.locator('#projectsGrid a').first();
    await projectLink.click();

    await expect(page).toHaveURL(/\/projects\/view\?id=/);
    await expect(page.locator('#projectName')).toContainText('View Test');
  });

  test('should delete a project from project view', async ({ page }) => {
    // Create a project then navigate to its view
    await page.goto('/projects/new');
    await page.fill('#name', 'To Delete');
    await page.fill('#description', 'Will be deleted');
    await page.selectOption('#evaluationType', 'apigreenscore');
    await page.click('button[type="submit"]');

    // Navigate to project view via dashboard
    await page.goto('/');
    const projectLink = page.locator('#projectsGrid a').first();
    await projectLink.click();
    await expect(page).toHaveURL(/\/projects\/view\?id=/);

    // Click delete button
    await page.click('#deleteBtn');

    // Confirm in modal
    const deleteModal = page.locator('#deleteModal');
    await expect(deleteModal).toBeVisible();
    await page.click('#confirmDeleteBtn');

    // Should redirect to dashboard
    await expect(page).toHaveURL('/');
  });

  test('should validate required fields on project creation', async ({ page }) => {
    await page.goto('/projects/new');

    // Try to submit without filling in the name
    await page.click('button[type="submit"]');

    // Should stay on the same page (HTML5 validation)
    await expect(page).toHaveURL(/\/projects\/new/);
  });
  test('toasts are announced to screen readers through a live region', async ({ page }) => {
    // Any toast works; an empty import is the shortest existing path to one.
    await page.goto('/');
    await page.click('#importBtnHero');
    await page.click('#confirmImportBtn');

    const toast = page.locator('.toast', { hasText: 'Select a file or paste JSON content.' });
    await expect(toast).toBeVisible();
    const isInLiveRegion = await toast.evaluate((el) => {
      for (let node: Element | null = el; node; node = node.parentElement) {
        const live = node.getAttribute('aria-live');
        const role = node.getAttribute('role');
        if (live === 'polite' || live === 'assertive' || role === 'status' || role === 'alert') return true;
      }
      return false;
    });
    expect(isInLiveRegion).toBe(true);
  });

  test.describe('Sample project', () => {
    const SAMPLE_NAME = 'Sample project: Weather API';
    const sampleButton = (page: import('@playwright/test').Page) =>
      page.getByRole('button', { name: 'Load a sample project' });

    test('welcome hero offers a keyboard reachable "Load a sample project" button', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('#welcomeHero')).toBeVisible();
      await expect(sampleButton(page)).toBeVisible();

      // Tab through the page until the button receives focus.
      let focused = false;
      for (let i = 0; i < 40 && !focused; i++) {
        await page.keyboard.press('Tab');
        focused = await sampleButton(page).evaluate((el) => el === document.activeElement).catch(() => false);
      }
      expect(focused).toBe(true);
    });

    test('loading the sample adds one project, hides the hero and shows a success toast', async ({ page }) => {
      await page.goto('/');
      await sampleButton(page).focus();
      await page.keyboard.press('Enter');

      await expect(page.locator('#projectsGrid').getByText(SAMPLE_NAME)).toBeVisible();
      await expect(page.locator('#welcomeHero')).toBeHidden();
      await expect(page.locator('.toast-success', { hasText: 'Sample project loaded.' })).toBeVisible();

      const storedNames = await page.evaluate(() =>
        (JSON.parse(localStorage.getItem('projects') ?? '[]') as Array<{ name: string }>).map((p) => p.name)
      );
      expect(storedNames).toEqual([SAMPLE_NAME]);
    });

    test('no sample button on a non-empty dashboard', async ({ page }) => {
      await page.goto('/');
      await sampleButton(page).click();
      await expect(page.locator('#projectsGrid').getByText(SAMPLE_NAME)).toBeVisible();

      await page.reload();
      await expect(page.locator('#projectsGrid').getByText(SAMPLE_NAME)).toBeVisible();
      await expect(sampleButton(page)).toHaveCount(0);
    });

    test('project view shows both completed evaluations with their scores', async ({ page }) => {
      await page.goto('/');
      await sampleButton(page).click();
      await page.locator('#projectsGrid a', { hasText: SAMPLE_NAME }).first().click();

      await expect(page).toHaveURL(/\/projects\/view\?id=/);
      await expect(page.locator('#projectName')).toContainText(SAMPLE_NAME);

      // API Green Score: score and section chart
      await page.getByLabel('Evaluation:').selectOption('apigreenscore');
      await expect(page.locator('#projectStatus')).toHaveText(/completed/i);
      await expect(page.locator('#projectScore')).toHaveText(/^\d+$/);
      await expect(page.locator('#chartCard')).toBeVisible();

      // EROOM: quick diagnosis card, advanced score and radar
      await page.getByLabel('Evaluation:').selectOption('eroom');
      await expect(page.locator('#projectStatus')).toHaveText(/completed/i);
      await expect(page.locator('#preliminaryCard')).toBeVisible();
      await expect(page.locator('#preliminaryScore')).toHaveText(/^\d+$/);
      await expect(page.locator('#projectScore')).toHaveText(/^\d+$/);
      await expect(page.locator('#chartCard')).toBeVisible();
    });

    test('deleting the sample brings the hero back and the sample can be loaded again', async ({ page }) => {
      await page.goto('/');
      await sampleButton(page).click();
      await page.locator('#projectsGrid a', { hasText: SAMPLE_NAME }).first().click();
      await expect(page).toHaveURL(/\/projects\/view\?id=/);

      await page.click('#deleteBtn');
      await expect(page.locator('#deleteModal')).toBeVisible();
      await page.click('#confirmDeleteBtn');

      await expect(page).toHaveURL('/');
      await expect(page.locator('#welcomeHero')).toBeVisible();
      await expect(sampleButton(page)).toBeVisible();

      await sampleButton(page).click();
      await expect(page.locator('#projectsGrid').getByText(SAMPLE_NAME)).toBeVisible();
    });
  });
});

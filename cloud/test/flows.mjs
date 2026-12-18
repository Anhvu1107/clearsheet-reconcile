export const flows = [
  async (page, click, see) => {
    await click("Auto-match");
    await see("5 / 7");
    await click("Import CSV");
    await see("1 new payments");
    await click("Add payments");
    await page.locator("tbody b").filter({ hasText: "BNK-908" }).waitFor();
    await click("Invoices");
    await see("Aster Design");
  },
];

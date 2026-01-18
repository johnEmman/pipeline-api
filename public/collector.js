(async function () {
  console.log("▶ Starting data collection...");
  if (window.__PIPELINE_COLLECTOR__) {
    alert("Collector already running");
    return;
  }
  window.__PIPELINE_COLLECTOR__ = true;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const results = [];

  async function waitForSerials(timeout = 2000) {
    const start = Date.now();

    while (Date.now() - start < timeout) {
      const dialog = document.querySelector("#dialog");
      if (dialog && dialog.offsetParent !== null) {
        const rows = dialog.querySelectorAll("tr.myNormalFont td:nth-child(2)");

        const serials = [...rows]
          .map((td) => td.innerText.trim())
          .filter(Boolean);

        if (serials.length) return serials;
      }
      await sleep(150);
    }
    return [];
  }

  const rows = [...document.querySelectorAll("table tr")].slice(1);

  for (const row of rows) {
    const cells = row.querySelectorAll("td");
    if (cells.length < 19) continue;

    const date = cells[1]?.innerText.trim();
    const itemCell = cells[10];
    const itemNumber = itemCell?.innerText.trim();
    const itemDesc = cells[11]?.innerText.trim();
    const qty = cells[12]?.innerText.trim();
    const unitSRP = cells[14]?.innerText.trim();
    const store = cells[19]?.innerText.trim();

    if (!itemNumber) continue;

    const link = itemCell.querySelector("a");
    if (!link) continue;

    link.click();
    await sleep(200);

    const serials = await waitForSerials();

    // try to close popup safely
    document.querySelector("#dialog .BackLink, #dialog .back")?.click();
    await sleep(400);

    if (!serials.length) {
      console.warn(`⚠ No serial for ${itemNumber}`);
      continue;
    }

    results.push({
      date,
      itemDesc,
      qty,
      unitSRP,
      store,
      serialNumbers: serials,
    });

    console.log(`✔ ${itemNumber}: ${serials.join(", ")}`);
  }

  console.log("✅ DONE");
  console.table(
    results.map((r) => ({
      Date: r.date,
      Description: r.itemDesc,
      Qty: r.qty,
      UnitSRP: r.unitSRP,
      Store: r.store,
      Serials: r.serialNumbers.join(", "),
    })),
  );
  async function sendToPipeline(data) {
    await fetch(
      "https://pipeline-api-production-5490.up.railway.app/api/ingest",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "sales-serial-popup",
          collectedAt: new Date().toISOString(),
          records: data,
        }),
      },
    );
  }
  await sendToPipeline(results);
  console.log("📦 Sent to pipeline");
})();

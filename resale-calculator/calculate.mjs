#!/usr/bin/env node
// CLI: node calculate.mjs <price> [category] [--ship-cost=N] [--self-ship] [--local]
//
// Prints net payout per platform, ranked best first, using the sourced fee
// data in fees.json (see that file's `sources` fields for citations).

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { computeAll } from "./calc.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const feesData = JSON.parse(readFileSync(join(__dirname, "fees.json"), "utf-8"));

function parseArgs(argv) {
  const args = { price: null, category: "everything", shipCost: 0, shipped: true };
  for (const arg of argv) {
    if (arg.startsWith("--ship-cost=")) args.shipCost = Number(arg.split("=")[1]);
    else if (arg === "--local") args.shipped = false;
    else if (arg === "--self-ship") args.selfShip = true;
    else if (args.price === null) args.price = Number(arg);
    else args.category = arg;
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));

if (!args.price || Number.isNaN(args.price)) {
  console.error(
    "Usage: node calculate.mjs <expected-sale-price> [category] [--ship-cost=N] [--self-ship] [--local]\n" +
      "  category: general | clothing_fashion | sneakers_streetwear | electronics | designer_luxury | everything (default)\n" +
      "  --ship-cost=N   what YOU pay to ship it yourself (eBay/Depop/Grailed), if not using a prepaid label\n" +
      "  --self-ship     mark that you're paying for shipping yourself (applies --ship-cost)\n" +
      "  --local         treat Facebook/OfferUp as local pickup (0% fee) instead of shipped"
  );
  process.exit(1);
}

const platformIds = feesData.categoryPresets[args.category];
if (!platformIds) {
  console.error(
    `Unknown category "${args.category}". Choose one of: ${Object.keys(feesData.categoryPresets).join(", ")}`
  );
  process.exit(1);
}

const results = computeAll(feesData, args.price, platformIds, {
  shipCost: args.selfShip ? args.shipCost : 0,
  shipped: args.shipped,
});

console.log(`\nEstimated net payout for a $${args.price.toFixed(2)} sale (category: ${args.category})`);
console.log(`Verified fee data as of ${feesData.verifiedAt} — see fees.json "sources" for citations.\n`);

const nameWidth = Math.max(...results.map((r) => r.name.length)) + 2;
console.log(
  `${"Platform".padEnd(nameWidth)}${"Fees".padStart(10)}${"Other".padStart(10)}${"You net".padStart(12)}`
);
for (const r of results) {
  const marker = r === results[0] ? " *" : "";
  console.log(
    `${r.name.padEnd(nameWidth)}${("$" + r.fee.toFixed(2)).padStart(10)}${("$" + r.otherCosts.toFixed(2)).padStart(
      10
    )}${("$" + r.net.toFixed(2)).padStart(12)}${marker}`
  );
  if (r.note) console.log(`  ${" ".repeat(nameWidth - 2)}note: ${r.note}`);
}
console.log(
  "\n* = best net payout for these inputs. This does NOT know your item's real market price —\n" +
    "  search each platform's SOLD/completed listings for comparable items first, then re-run\n" +
    "  with that number. Fees change often; re-verify against the sources before a big decision."
);

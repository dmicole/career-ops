// Pure fee-math functions, shared by calculate.mjs (Node CLI) and index.html (browser).
// No I/O here — callers supply the fees.json data and the user's inputs.

export function computePlatform(platform, price, opts = {}) {
  const shipCost = Number(opts.shipCost) || 0;
  const shipped = opts.shipped !== false; // for local_or_shipped platforms, default to shipped
  let fee = 0;
  let otherCosts = 0;
  let note = "";

  switch (platform.id) {
    case "ebay": {
      const percent = opts.hasStore ? platform.percentWithStore : platform.percent;
      const perOrder =
        price <= platform.perOrderFeeUnderThreshold.maxPrice
          ? platform.perOrderFeeUnderThreshold.fee
          : platform.perOrderFee;
      fee = (price * percent) / 100 + perOrder;
      if (platform.sellerHandlesShipping) otherCosts = shipCost;
      break;
    }
    case "poshmark": {
      fee = price < 15 ? platform.flatFeeUnder15 : (price * platform.percentAt15Plus) / 100;
      break;
    }
    case "mercari": {
      fee = (price * platform.percent) / 100;
      break;
    }
    case "stockx": {
      const level = opts.stockxLevel || "new";
      const transactionPercent = platform.transactionPercentByLevel[level];
      fee = (price * (transactionPercent + platform.processingPercent)) / 100;
      otherCosts = platform.shippingToAuthCenterFee;
      break;
    }
    case "depop": {
      fee = (price * platform.percent) / 100 + platform.flatProcessingFee;
      if (platform.sellerHandlesShipping) otherCosts = shipCost;
      break;
    }
    case "facebook": {
      if (!shipped) {
        fee = 0;
      } else {
        const percent = opts.facebookHighEstimate ? platform.shippedPercentHigh : platform.shippedPercentLow;
        fee = (price * percent) / 100;
        note = `Estimate uses ${percent}% — sources disagree (5-10%), confirm at checkout.`;
      }
      break;
    }
    case "goat": {
      const rating = opts.goatRating || "90plus";
      const commissionPercent = platform.commissionPercentByRating[rating];
      fee = (price * commissionPercent) / 100 + platform.flatSellerFee;
      if (opts.goatCashout) fee += (price * platform.cashoutPercent) / 100;
      break;
    }
    case "offerup": {
      if (!shipped) {
        fee = 0;
      } else {
        fee = Math.max((price * platform.shippedPercent) / 100, platform.shippedMinFee);
      }
      break;
    }
    case "grailed": {
      const commissionPercent =
        price >= platform.commissionThreshold ? platform.commissionPercentHigh : platform.commissionPercentLow;
      const commissionFee =
        price >= platform.commissionThreshold
          ? (price * commissionPercent) / 100
          : Math.max((price * commissionPercent) / 100, platform.commissionMinFeeLow);
      const processingFee = (price * platform.processingPercent) / 100 + platform.processingFlatFee;
      fee = commissionFee + processingFee;
      if (platform.sellerHandlesShipping) otherCosts = shipCost;
      break;
    }
    case "vinted":
    case "local_cash": {
      fee = 0;
      break;
    }
    default:
      throw new Error(`Unknown platform id: ${platform.id}`);
  }

  const net = price - fee - otherCosts;
  return {
    id: platform.id,
    name: platform.name,
    fee: round2(fee),
    otherCosts: round2(otherCosts),
    net: round2(net),
    note,
  };
}

export function computeAll(feesData, price, platformIds, opts = {}) {
  const results = feesData.platforms
    .filter((p) => platformIds.includes(p.id))
    .map((p) => computePlatform(p, price, opts));
  results.sort((a, b) => b.net - a.net);
  return results;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

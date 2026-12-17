/* ==========================================================================
   AGS Fin Corp — tools.js
   Interactive financial tools: SIP growth, retirement corpus and home-loan
   EMI, plus the personalised Plan Studio (saved locally in the browser).

   Everything here is first-party, dependency-free and works by updating
   existing DOM text — no innerHTML anywhere.
   ========================================================================== */

(function () {
  "use strict";

  var doc = document;

  var reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  var hasObserver = "IntersectionObserver" in window;

  /* ------------------------------------------------------------------
     Formatting helpers
     ------------------------------------------------------------------ */

  var el = function (id) {
    return doc.getElementById(id);
  };

  var num = function (id) {
    var node = el(id);
    return node ? parseFloat(node.value) : 0;
  };

  var formatINR = function (value) {
    return "₹" + Math.round(value).toLocaleString("en-IN");
  };

  var trimNumber = function (value) {
    return String(Math.round(value * 100) / 100);
  };

  var compactINR = function (value) {
    if (value >= 1e7) return "₹" + trimNumber(value / 1e7) + " Cr";
    if (value >= 1e5) return "₹" + trimNumber(value / 1e5) + " L";
    if (value >= 1e3) return "₹" + trimNumber(value / 1e3) + " K";
    return formatINR(value);
  };

  var pluralYears = function (value) {
    return value + (value === 1 ? " year" : " years");
  };

  var percentLabel = function (value, suffix) {
    return trimNumber(value) + (suffix || "% a year");
  };

  /* ------------------------------------------------------------------
     Animated number tweening
     ------------------------------------------------------------------ */

  var tweenText = function (node, to, format) {
    if (!node) return;

    var from = parseFloat(node.getAttribute("data-value"));
    var token;

    if (isNaN(from)) from = to;

    node.setAttribute("data-value", String(to));

    if (reducedMotion || from === to) {
      node.textContent = format(to);
      return;
    }

    token = (node.__tweenToken || 0) + 1;
    node.__tweenToken = token;

    var startTime = null;
    var duration = 560;

    var tick = function (now) {
      if (node.__tweenToken !== token) return;
      if (startTime === null) startTime = now;

      var progress = Math.min(1, (now - startTime) / duration);
      var eased = 1 - Math.pow(1 - progress, 3);

      node.textContent = format(from + (to - from) * eased);

      if (progress < 1) window.requestAnimationFrame(tick);
    };

    window.requestAnimationFrame(tick);
  };

  /* ------------------------------------------------------------------
     Range controls: filled track + live output labels
     ------------------------------------------------------------------ */

  var syncRange = function (input) {
    var min = parseFloat(input.min);
    var max = parseFloat(input.max);
    var value = parseFloat(input.value);
    var ratio = max > min ? (value - min) / (max - min) : 0;

    input.style.setProperty("--fill", (ratio * 100).toFixed(2) + "%");
  };

  var outputFormatters = {
    "sip-monthly": function (v) { return formatINR(v); },
    "sip-years": function (v) { return pluralYears(v); },
    "sip-rate": function (v) { return percentLabel(v); },
    "sip-stepup": function (v) {
      return v === 0 ? "No step-up" : v + "% each year";
    },
    "ret-age": function (v) { return pluralYears(v); },
    "ret-expense": function (v) { return formatINR(v); },
    "ret-savings": function (v) { return compactINR(v); },
    "ret-retire-age": function (v) { return pluralYears(v); },
    "ret-inflation": function (v) { return percentLabel(v); },
    "ret-rate": function (v) { return percentLabel(v); },
    "ret-post-rate": function (v) { return percentLabel(v); },
    "loan-amount": function (v) { return compactINR(v); },
    "loan-rate": function (v) { return percentLabel(v); },
    "loan-years": function (v) { return pluralYears(v); },
    "plan-horizon": function (v) { return pluralYears(v); },
    "plan-target": function (v) { return compactINR(v); },
    "plan-capacity": function (v) { return formatINR(v); }
  };

  var syncOutput = function (input) {
    var out = el(input.id + "-out");
    var format = outputFormatters[input.id];
    if (out && format) out.textContent = format(parseFloat(input.value));
  };

  var syncAllRanges = function () {
    doc.querySelectorAll('input[type="range"]').forEach(function (input) {
      syncRange(input);
      syncOutput(input);
    });
  };

  /* ------------------------------------------------------------------
     Donut charts
     ------------------------------------------------------------------ */

  var DONUT_C = 2 * Math.PI * 52; /* ≈ 326.73 */

  var setDonut = function (root, fractionA, fractionB) {
    if (!root) return;

    var segA = root.querySelector(".donut__seg--a");
    var segB = root.querySelector(".donut__seg--b");
    var a = Math.max(0, Math.min(1, fractionA || 0));
    var b = Math.max(0, Math.min(1 - a, fractionB || 0));

    if (segA) {
      segA.style.strokeDasharray = a * DONUT_C + " " + DONUT_C;
    }

    if (segB) {
      segB.style.strokeDasharray = b * DONUT_C + " " + DONUT_C;
      segB.style.strokeDashoffset = -(a * DONUT_C);
    }
  };

  /* ------------------------------------------------------------------
     Debounced live-region announcements
     ------------------------------------------------------------------ */

  var statusTimers = {};

  var announce = function (key, text) {
    window.clearTimeout(statusTimers[key]);
    statusTimers[key] = window.setTimeout(function () {
      var region = doc.querySelector('[data-status="' + key + '"]');
      if (region) region.textContent = text;
    }, 850);
  };

  /* ==================================================================
     1. SIP growth
     ================================================================== */

  var calcSip = function (monthly, years, annualRate, stepUpPct) {
    var rate = annualRate / 100 / 12;
    var months = Math.round(years * 12);
    var balance = 0;
    var invested = 0;
    var yearly = [];
    var month;

    for (month = 1; month <= months; month += 1) {
      var contribution =
        monthly * Math.pow(1 + stepUpPct / 100, Math.floor((month - 1) / 12));

      balance = (balance + contribution) * (1 + rate);
      invested += contribution;

      if (month % 12 === 0) yearly.push(balance);
    }

    return {
      corpus: balance,
      invested: invested,
      gains: balance - invested,
      yearly: yearly
    };
  };

  var curveLine = el("sip-line");
  var curveArea = el("sip-area");
  var curveTip = el("sip-tip");
  var curvePrimed = false;

  var updateCurve = function (yearly) {
    if (!curveLine || !curveArea || !curveTip || !yearly.length) return;

    var max = yearly[yearly.length - 1];
    var count = yearly.length;
    var parts = ["M 0 250"];
    var lastY = 250;
    var k;

    if (max <= 0) max = 1;

    for (k = 0; k < count; k += 1) {
      var x = ((k + 1) / count) * 600;
      var y = 250 - (yearly[k] / max) * 186;

      lastY = y;
      parts.push("L " + x.toFixed(1) + " " + y.toFixed(1));
    }

    var path = parts.join(" ");

    curveLine.setAttribute("d", path);
    curveArea.setAttribute("d", path + " L 600 250 Z");
    curveTip.setAttribute("cx", "594");
    curveTip.setAttribute("cy", lastY.toFixed(1));
  };

  var primeCurve = function () {
    if (curvePrimed || !curveLine || reducedMotion) return;

    try {
      var length = curveLine.getTotalLength();
      if (!length) return;

      curvePrimed = true;
      curveLine.style.strokeDasharray = length + " " + length;
      curveLine.style.strokeDashoffset = String(length);

      /* Force a layout so the transition below actually runs. */
      curveLine.getBoundingClientRect();

      curveLine.style.transition = "stroke-dashoffset 1100ms cubic-bezier(0.22, 1, 0.36, 1)";
      curveLine.style.strokeDashoffset = "0";

      window.setTimeout(function () {
        curveLine.style.transition = "";
        curveLine.style.strokeDasharray = "";
        curveLine.style.strokeDashoffset = "";
      }, 1300);
    } catch (error) {
      curvePrimed = true;
    }
  };

  var updateSip = function () {
    var monthly = num("sip-monthly");
    var years = num("sip-years");
    var rate = num("sip-rate");
    var stepUp = num("sip-stepup");

    var result = calcSip(monthly, years, rate, stepUp);
    var gainsPct =
      result.corpus > 0 ? (result.gains / result.corpus) * 100 : 0;

    tweenText(el("sip-corpus"), result.corpus, formatINR);
    tweenText(el("sip-invested"), result.invested, formatINR);
    tweenText(el("sip-gains"), result.gains, formatINR);
    tweenText(el("sip-gains-pct"), gainsPct, function (value) {
      return Math.round(value) + "%";
    });

    var horizon = el("sip-horizon");
    if (horizon) horizon.textContent = pluralYears(years);

    var end = el("sip-curve-end");
    if (end) {
      end.textContent = "Year " + years + " · " + formatINR(result.corpus);
    }

    setDonut(
      doc.querySelector("#panel-sip .donut"),
      result.corpus > 0 ? result.invested / result.corpus : 0,
      result.corpus > 0 ? result.gains / result.corpus : 0
    );

    updateCurve(result.yearly);

    announce(
      "sip",
      "Estimated corpus " +
        formatINR(result.corpus) +
        " from " +
        formatINR(result.invested) +
        " invested over " +
        pluralYears(years) +
        "."
    );
  };

  /* ==================================================================
     2. Retirement
     ================================================================== */

  var RETIREMENT_YEARS = 25;

  var calcRetirement = function (options) {
    var yearsToRetire = Math.max(1, options.retireAge - options.age);
    var futureMonthly =
      options.expense * Math.pow(1 + options.inflation / 100, yearsToRetire);
    var futureAnnual = futureMonthly * 12;

    /* Real (inflation-adjusted) return while drawing the corpus. */
    var real = Math.max((options.postRate - options.inflation) / 100, 0.005);
    var annuityFactor =
      (1 - Math.pow(1 + real, -RETIREMENT_YEARS)) / real;
    var corpus = futureAnnual * annuityFactor;

    var monthlyRate = options.preRate / 100 / 12;
    var months = yearsToRetire * 12;
    var existingFV = options.savings * Math.pow(1 + monthlyRate, months);
    var gap = Math.max(0, corpus - existingFV);

    var factor =
      monthlyRate > 0
        ? ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) *
          (1 + monthlyRate)
        : months;

    var sip = factor > 0 ? gap / factor : 0;
    var fundedPct =
      corpus > 0 ? Math.min(100, (existingFV / corpus) * 100) : 0;

    return {
      corpus: corpus,
      futureMonthly: futureMonthly,
      sip: sip,
      fundedPct: fundedPct,
      yearsToRetire: yearsToRetire
    };
  };

  var updateRetire = function () {
    var result = calcRetirement({
      age: num("ret-age"),
      expense: num("ret-expense"),
      savings: num("ret-savings"),
      retireAge: num("ret-retire-age"),
      inflation: num("ret-inflation"),
      preRate: num("ret-rate"),
      postRate: num("ret-post-rate")
    });

    tweenText(el("ret-corpus"), result.corpus, formatINR);
    tweenText(el("ret-future-expense"), result.futureMonthly, formatINR);
    tweenText(el("ret-sip"), result.sip, formatINR);
    tweenText(el("ret-funded-pct"), result.fundedPct, function (value) {
      return Math.round(value) + "%";
    });

    var yearsLeft = el("ret-years-left");
    if (yearsLeft) yearsLeft.textContent = pluralYears(RETIREMENT_YEARS);

    setDonut(
      doc.querySelector("#panel-retire .donut"),
      result.fundedPct / 100,
      0
    );

    announce(
      "retire",
      "Corpus required " +
        formatINR(result.corpus) +
        ". Suggested monthly SIP " +
        formatINR(result.sip) +
        "."
    );
  };

  /* ==================================================================
     3. Home loan
     ================================================================== */

  var calcLoan = function (amount, annualRate, years) {
    var rate = annualRate / 100 / 12;
    var months = years * 12;

    var emi =
      rate > 0
        ? (amount * rate * Math.pow(1 + rate, months)) /
          (Math.pow(1 + rate, months) - 1)
        : amount / months;

    var total = emi * months;
    var balance = amount;
    var yearly = [];
    var y;
    var m;

    for (y = 1; y <= years; y += 1) {
      for (m = 0; m < 12; m += 1) {
        balance = balance + balance * rate - emi;
        if (balance < 0) balance = 0;
      }
      yearly.push(balance);
    }

    return {
      emi: emi,
      total: total,
      interest: total - amount,
      yearly: yearly
    };
  };

  var barsContainer = el("loan-bars");

  var renderLoanBars = function (yearly) {
    if (!barsContainer || !yearly.length) return;

    if (barsContainer.childElementCount !== yearly.length) {
      while (barsContainer.firstChild) {
        barsContainer.removeChild(barsContainer.firstChild);
      }

      yearly.forEach(function () {
        var column = doc.createElement("div");
        column.className = "bars__col";

        var fill = doc.createElement("span");
        fill.className = "bars__fill";

        column.appendChild(fill);
        barsContainer.appendChild(column);
      });
    }

    var max = yearly[0] || 1;

    yearly.forEach(function (balance, index) {
      var column = barsContainer.children[index];
      var fill = column && column.firstChild;
      if (!fill) return;

      var height = Math.max(1.5, (balance / max) * 100);
      fill.style.height = height.toFixed(1) + "%";
    });
  };

  var updateLoan = function () {
    var amount = num("loan-amount");
    var rate = num("loan-rate");
    var years = num("loan-years");

    var result = calcLoan(amount, rate, years);
    var interestPct = result.total > 0 ? (result.interest / result.total) * 100 : 0;

    tweenText(el("loan-emi"), result.emi, formatINR);
    tweenText(el("loan-total"), result.total, formatINR);
    tweenText(el("loan-interest"), result.interest, formatINR);
    tweenText(el("loan-interest-pct"), interestPct, function (value) {
      return Math.round(value) + "%";
    });

    var horizon = el("loan-horizon");
    if (horizon) horizon.textContent = pluralYears(years);

    var barsEnd = el("loan-bars-end");
    if (barsEnd) barsEnd.textContent = "Year " + years;

    setDonut(
      doc.querySelector("#panel-loan .donut"),
      result.total > 0 ? amount / result.total : 0,
      result.total > 0 ? result.interest / result.total : 0
    );

    renderLoanBars(result.yearly);

    announce(
      "loan",
      "EMI " +
        formatINR(result.emi) +
        " over " +
        pluralYears(years) +
        ". Total interest " +
        formatINR(result.interest) +
        "."
    );
  };

  /* ==================================================================
     4. Tabs
     ================================================================== */

  var tabs = Array.prototype.slice.call(
    doc.querySelectorAll('[role="tab"]')
  );

  var panelUpdaters = {
    sip: updateSip,
    retire: updateRetire,
    loan: updateLoan
  };

  var selectTab = function (tab, moveFocus) {
    tabs.forEach(function (candidate) {
      var isSelected = candidate === tab;
      var panel = el(candidate.getAttribute("aria-controls"));

      candidate.setAttribute("aria-selected", isSelected ? "true" : "false");
      candidate.tabIndex = isSelected ? 0 : -1;

      if (panel) panel.hidden = !isSelected;
    });

    if (moveFocus) tab.focus();

    var updater = panelUpdaters[tab.getAttribute("data-tab")];
    if (updater) updater();
  };

  tabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () {
      selectTab(tab, false);
    });

    tab.addEventListener("keydown", function (event) {
      var next = null;

      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        next = tabs[(index + 1) % tabs.length];
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        next = tabs[(index - 1 + tabs.length) % tabs.length];
      } else if (event.key === "Home") {
        next = tabs[0];
      } else if (event.key === "End") {
        next = tabs[tabs.length - 1];
      }

      if (next) {
        event.preventDefault();
        selectTab(next, true);
      }
    });
  });

  /* ==================================================================
     5. Plan studio
     ================================================================== */

  var STORAGE_KEY = "ags-plan-v1";
  var DRAFT_KEY = "ags-plan-draft";

  var planRoot = doc.querySelector("[data-plan]");

  var GOAL_LABELS = {
    wealth: "Wealth creation",
    retirement: "Retirement",
    home: "Home",
    education: "Child's education",
    protection: "Protection"
  };

  var RISK_LABELS = {
    conservative: "Conservative",
    balanced: "Balanced",
    aggressive: "Aggressive"
  };

  var BASE_ALLOCATIONS = {
    conservative: { equity: 30, debt: 55, gold: 10, cash: 5 },
    balanced: { equity: 60, debt: 25, gold: 10, cash: 5 },
    aggressive: { equity: 80, debt: 10, gold: 7, cash: 3 }
  };

  var ASSET_RETURNS = {
    equity: 11.5,
    debt: 7.5,
    gold: 9,
    cash: 4.5
  };

  var GOAL_NOTES = {
    wealth:
      "Once the SIP is running, we would add an annual rebalance so the portfolio stays on target.",
    retirement:
      "We would stress-test this against inflation and build a debt ladder for the years just before you stop work.",
    home:
      "Keep the down-payment corpus in short-duration debt as the purchase date approaches.",
    education:
      "Education dates are fixed, so we would de-risk gradually from year ten onward.",
    protection:
      "We would start with an emergency reserve and the right cover, then invest whatever is left."
  };

  var RISK_NOTES = {
    conservative:
      "A conservative mix puts capital preservation first—steadier progress, smaller swings.",
    balanced: "",
    aggressive: ""
  };

  var allocationFor = function (risk, horizon) {
    var base = BASE_ALLOCATIONS[risk] || BASE_ALLOCATIONS.balanced;
    var equity = base.equity;
    var debt = base.debt;
    var gold = base.gold;
    var cash = base.cash;

    if (horizon >= 20) {
      equity += 6;
      debt -= 6;
    } else if (horizon >= 10) {
      equity += 3;
      debt -= 3;
    } else if (horizon < 5) {
      equity -= 12;
      debt += 8;
      cash += 4;
    } else if (horizon < 8) {
      equity -= 6;
      debt += 4;
      cash += 2;
    }

    equity = Math.max(5, equity);
    debt = Math.max(5, debt);
    gold = Math.max(5, gold);
    cash = Math.max(2, cash);

    /* Round to whole numbers, keeping the total at exactly 100. */
    equity = Math.round(equity);
    debt = Math.round(debt);
    gold = Math.round(gold);
    cash = 100 - equity - debt - gold;

    if (cash < 2) {
      equity -= 2 - cash;
      cash = 2;
    }

    return { equity: equity, debt: debt, gold: gold, cash: cash };
  };

  var blendedReturn = function (allocation) {
    return (
      (allocation.equity * ASSET_RETURNS.equity +
        allocation.debt * ASSET_RETURNS.debt +
        allocation.gold * ASSET_RETURNS.gold +
        allocation.cash * ASSET_RETURNS.cash) /
      100
    );
  };

  var monthlyFactor = function (annualRatePct, months) {
    var rate = annualRatePct / 100 / 12;
    if (rate <= 0) return months;
    return ((Math.pow(1 + rate, months) - 1) / rate) * (1 + rate);
  };

  var readPlan = function () {
    var goalInput = planRoot.querySelector('input[name="plan-goal"]:checked');
    var riskInput = planRoot.querySelector('input[name="plan-risk"]:checked');

    return {
      name: (el("plan-name").value || "").trim().slice(0, 40),
      goal: goalInput ? goalInput.value : "wealth",
      risk: riskInput ? riskInput.value : "balanced",
      horizon: num("plan-horizon"),
      target: num("plan-target"),
      capacity: num("plan-capacity")
    };
  };

  var planDefaults = {
    name: "",
    goal: "wealth",
    risk: "balanced",
    horizon: 15,
    target: 5000000,
    capacity: 25000
  };

  var applyPlanState = function (state) {
    el("plan-name").value = state.name || "";

    var goal = doc.getElementById("goal-" + state.goal);
    if (goal) goal.checked = true;

    var risk = doc.getElementById("risk-" + state.risk);
    if (risk) risk.checked = true;

    el("plan-horizon").value = String(state.horizon);
    el("plan-target").value = String(state.target);
    el("plan-capacity").value = String(state.capacity);

    syncAllRanges();
  };

  var loadPlanState = function () {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (error) {
      return null;
    }
  };

  var savePlanState = function (state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      /* Private browsing: the plan still works, it just will not persist. */
    }
  };

  var clearPlanState = function () {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      /* Ignore. */
    }
  };

  var initialsFor = function (name) {
    if (!name) return "AG";

    var words = name.split(/\s+/).filter(Boolean);
    var first = words[0].charAt(0);
    var second = words.length > 1 ? words[1].charAt(0) : "";

    return (first + second).toUpperCase();
  };

  var greetingFor = function (name) {
    var hour = new Date().getHours();
    var part =
      hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

    return name ? part + ", " + name : "Your plan snapshot";
  };

  var planScoreFor = function (state, suggestedSip) {
    var fit;

    if (state.risk === "aggressive") {
      fit = state.horizon >= 10 ? 30 : state.horizon >= 5 ? 15 : 0;
    } else if (state.risk === "balanced") {
      fit = state.horizon >= 3 ? 30 : 10;
    } else {
      fit = 30;
    }

    var ratio = suggestedSip > 0 ? state.capacity / suggestedSip : 2;
    var capacityScore =
      ratio >= 1.2 ? 30 : ratio >= 0.8 ? 24 : ratio >= 0.5 ? 15 : 8;

    var personalScore = (state.goal ? 10 : 0) + (state.name ? 10 : 0);
    var horizonScore =
      state.horizon >= 10 ? 20 : state.horizon >= 5 ? 12 : 6;

    return Math.min(
      100,
      fit + capacityScore + personalScore + horizonScore
    );
  };

  var buildPlanNote = function (state, suggestedSip) {
    var riskLine;

    if (state.risk === "conservative") {
      riskLine = RISK_NOTES.conservative;
    } else if (state.risk === "aggressive") {
      riskLine =
        "An aggressive allocation suits a " +
        state.horizon +
        "-year horizon: more equity for more growth, and the temperament to ride out the dips.";
    } else {
      riskLine =
        "A balanced allocation fits a " +
        state.horizon +
        "-year horizon: growth when you need it, ballast when markets wobble.";
    }

    var capacityLine =
      state.capacity >= suggestedSip
        ? "your " +
          formatINR(state.capacity) +
          " capacity leaves room to step up each year."
        : "your " +
          formatINR(state.capacity) +
          " capacity suggests a smaller target or a longer horizon.";

    var moneyLine =
      "Targeting " +
      compactINR(state.target) +
      " needs about " +
      formatINR(suggestedSip) +
      " a month—";

    return (
      riskLine + " " + moneyLine + capacityLine + " " + GOAL_NOTES[state.goal]
    );
  };

  var buildPlanDraft = function (state, allocation, suggestedSip, score) {
    return [
      "I built a plan snapshot on the AGS Fin Corp tools page:",
      "",
      "Goal: " + GOAL_LABELS[state.goal],
      "Risk profile: " + RISK_LABELS[state.risk],
      "Horizon: " + pluralYears(state.horizon),
      "Target corpus: " + compactINR(state.target),
      "Suggested monthly investment: " +
        formatINR(suggestedSip) +
        " (my capacity: " +
        formatINR(state.capacity) +
        ")",
      "Suggested allocation: " +
        allocation.equity +
        "% equity / " +
        allocation.debt +
        "% debt / " +
        allocation.gold +
        "% gold / " +
        allocation.cash +
        "% cash",
      "Plan strength: " + score + "/100",
      "",
      "I would like to review this with an advisor."
    ].join("\n");
  };

  var planSaveTimer = null;

  var updatePlan = function () {
    if (!planRoot) return;

    var state = readPlan();
    var allocation = allocationFor(state.risk, state.horizon);
    var rate = blendedReturn(allocation);
    var suggestedSip =
      state.target / monthlyFactor(rate, state.horizon * 12);
    var score = planScoreFor(state, suggestedSip);

    /* Greeting + summary line */
    var greeting = el("plan-greeting");
    if (greeting) greeting.textContent = greetingFor(state.name);

    var avatar = el("plan-avatar");
    if (avatar) avatar.textContent = initialsFor(state.name);

    var sub = el("plan-greet-sub");
    if (sub) {
      sub.textContent =
        RISK_LABELS[state.risk] +
        " · " +
        GOAL_LABELS[state.goal] +
        " · " +
        pluralYears(state.horizon) +
        " horizon";
    }

    /* Strength ring + suggested SIP */
    tweenText(el("plan-score"), score, function (value) {
      return String(Math.round(value));
    });

    setDonut(doc.querySelector(".donut--score"), score / 100, 0);

    tweenText(el("plan-sip"), suggestedSip, formatINR);

    var sipHint = el("plan-sip-hint");
    if (sipHint) {
      sipHint.textContent =
        "to reach " +
        compactINR(state.target) +
        " in " +
        pluralYears(state.horizon);
    }

    /* Allocation bars */
    var setBar = function (key, value) {
      var fill = el("plan-bar-" + key);
      var label = el("plan-pct-" + key);
      if (fill) fill.style.width = value + "%";
      if (label) label.textContent = value + "%";
    };

    setBar("equity", allocation.equity);
    setBar("debt", allocation.debt);
    setBar("gold", allocation.gold);
    setBar("cash", allocation.cash);

    /* Advisor note */
    var note = el("plan-note");
    if (note) note.textContent = buildPlanNote(state, suggestedSip);

    /* Persist (debounced) */
    window.clearTimeout(planSaveTimer);
    planSaveTimer = window.setTimeout(function () {
      savePlanState(state);
    }, 300);

    announce(
      "plan",
      "Plan strength " +
        score +
        " out of 100. Suggested monthly investment " +
        formatINR(suggestedSip) +
        "."
    );
  };

  var bindPlan = function () {
    if (!planRoot) return;

    var saved = loadPlanState();
    if (saved && typeof saved === "object") {
      applyPlanState(saved);
    }

    planRoot
      .querySelectorAll("[data-plan-input]")
      .forEach(function (input) {
        var eventName =
          input.type === "radio" || input.type === "text" ? "change" : "input";

        if (input.type === "text") eventName = "input";

        input.addEventListener(eventName, function () {
          if (input.type === "range") {
            syncRange(input);
            syncOutput(input);
          }
          updatePlan();
        });

        if (input.type === "text") {
          input.addEventListener("change", updatePlan);
        }
      });

    var reset = planRoot.querySelector("[data-plan-reset]");
    if (reset) {
      reset.addEventListener("click", function () {
        clearPlanState();
        applyPlanState(planDefaults);
        updatePlan();
      });
    }

    var cta = planRoot.querySelector("[data-plan-cta]");
    if (cta) {
      cta.addEventListener("click", function () {
        var state = readPlan();
        var allocation = allocationFor(state.risk, state.horizon);
        var suggestedSip =
          state.target /
          monthlyFactor(blendedReturn(allocation), state.horizon * 12);
        var score = planScoreFor(state, suggestedSip);

        try {
          window.sessionStorage.setItem(
            DRAFT_KEY,
            buildPlanDraft(state, allocation, suggestedSip, score)
          );
        } catch (error) {
          /* Nothing sensitive is lost if storage is unavailable. */
        }
      });
    }

    updatePlan();
  };

  /* ==================================================================
     6. Wiring
     ================================================================== */

  var bindToolInputs = function () {
    doc.querySelectorAll("[data-tool-input]").forEach(function (input) {
      var updater = panelUpdaters[input.getAttribute("data-tool-input")];

      input.addEventListener("input", function () {
        syncRange(input);
        syncOutput(input);
        if (updater) updater();
      });
    });
  };

  var init = function () {
    syncAllRanges();
    bindToolInputs();
    bindPlan();

    /* Compute all three panels up front so switched tabs are never empty. */
    updateSip();
    updateRetire();
    updateLoan();

    /* Draw the growth curve when the stage first scrolls into view. */
    if (hasObserver && curveLine) {
      var stage = doc.querySelector(".tool-stage");
      if (stage) {
        var stageObserver = new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              if (!entry.isIntersecting) return;
              primeCurve();
              stageObserver.disconnect();
            });
          },
          { threshold: 0.25 }
        );
        stageObserver.observe(stage);
      } else {
        primeCurve();
      }
    }
  };

  init();
})();

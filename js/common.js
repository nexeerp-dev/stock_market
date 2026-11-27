/* ==========================================================
   StockSprouts — shared helpers: nav, theme, progress, quiz,
   glossary tooltips, confetti, maths & data generators
   ========================================================== */
(function () {
  "use strict";

  const LEVELS = [
    { id: "basics", href: "basics.html", icon: "🌱", title: "Level 1 · Market Basics", short: "Basics", color: "#dcfce7",
      blurb: "What a stock is, why prices move, exchanges, bulls & bears — explained with a lemonade stand.",
      lessons: ["what-is-stock", "why-companies-sell", "exchange", "price-moves", "bulls-bears", "indices", "how-to-buy", "orders", "invest-vs-trade"] },
    { id: "charts", href: "charts.html", icon: "🕯️", title: "Level 2 · Reading Charts", short: "Charts", color: "#fef3c7",
      blurb: "Line, bar & candlestick charts, timeframes, volume and the classic candle patterns.",
      lessons: ["why-charts", "chart-types", "candle-anatomy", "timeframes", "volume", "single-candles", "multi-candles"] },
    { id: "technical", href: "technical.html", icon: "📈", title: "Level 3 · Technical Analysis", short: "Technical", color: "#e0f2fe",
      blurb: "Trends, support & resistance, moving averages, RSI, MACD, Bollinger Bands, chart patterns, Fibonacci.",
      lessons: ["ta-idea", "trends", "support-resistance", "moving-averages", "rsi", "macd", "bollinger", "chart-patterns", "fibonacci", "divergence", "confluence"] },
    { id: "fundamental", href: "fundamental.html", icon: "🏦", title: "Level 4 · Fundamental Analysis", short: "Fundamental", color: "#ede9fe",
      blurb: "Read financial statements like a detective: revenue, profit, EPS, P/E, ROE, debt, cash flow, moats & valuation.",
      lessons: ["fa-idea", "income-statement", "balance-sheet", "cash-flow", "ratios", "valuation", "dcf", "moat", "dividends", "red-flags"] },
    { id: "advanced", href: "advanced.html", icon: "🚀", title: "Level 5 · Advanced & Pro Skills", short: "Advanced", color: "#fee2e2",
      blurb: "Compounding, risk management, position sizing, diversification, options, futures, psychology & building a plan.",
      lessons: ["compounding", "risk-reward", "position-sizing", "diversification", "options", "futures-short", "market-cycles", "psychology", "trading-plan"] },
    { id: "investing", href: "investing.html", icon: "🧺", title: "Level 6 · Investing Playbook", short: "Investing", color: "#ccfbf1",
      blurb: "Asset classes, mutual funds & ETFs, SIPs, bonds, asset allocation, rebalancing, investing styles, corporate actions, risk metrics, taxes & goals.",
      lessons: ["asset-classes", "funds", "sip", "bonds", "allocation", "rebalancing", "styles", "corporate-actions", "risk-metrics", "goals-taxes"] },
    { id: "trading", href: "trading.html", icon: "⚡", title: "Level 7 · Trading Playbook", short: "Trading", color: "#ffedd5",
      blurb: "Trading styles, sessions & gaps, Stochastic/ATR/VWAP/OBV/Supertrend, pivots, 5 strategies, a backtester, ATR stops, F&O spreads, journaling & algo trading.",
      lessons: ["trading-styles", "sessions", "more-indicators", "pivots", "strategies", "backtester", "atr-stops", "fo-strategies", "journal", "algo-safety"] },
    { id: "practice", href: "practice.html", icon: "🎮", title: "Practice Arena", short: "Practice", color: "#fce7f3",
      blurb: "Paper-trade on a live-simulated market, play candle & pattern games and take the final exam.",
      lessons: ["sim", "candle-game", "trend-game", "final-exam"] }
  ];

  // ---------------------------------------------------------- storage
  const KEY = "stocksprouts-v1";
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* ignore */ } }
  const state = load();
  state.done = state.done || {};
  state.quiz = state.quiz || {};

  const Progress = {
    isDone(level, lesson) { return !!state.done[level + "/" + lesson]; },
    setDone(level, lesson, v) { if (v) state.done[level + "/" + lesson] = 1; else delete state.done[level + "/" + lesson]; save(state); },
    levelPct(levelId) {
      const L = LEVELS.find(l => l.id === levelId); if (!L) return 0;
      const n = L.lessons.filter(x => state.done[levelId + "/" + x]).length;
      return Math.round(100 * n / L.lessons.length);
    },
    totalPct() {
      let all = 0, d = 0;
      LEVELS.forEach(L => L.lessons.forEach(x => { all++; if (state.done[L.id + "/" + x]) d++; }));
      return Math.round(100 * d / all);
    },
    setQuiz(id, score, total) {
      const prev = state.quiz[id];
      if (!prev || score / total > prev.s / prev.t) { state.quiz[id] = { s: score, t: total }; save(state); }
    },
    getQuiz(id) { return state.quiz[id]; },
    get(k, d) { return state[k] === undefined ? d : state[k]; },
    set(k, v) { state[k] = v; save(state); },
    reset() { try { localStorage.removeItem(KEY); } catch (e) { } location.reload(); }
  };

  // ---------------------------------------------------------- theme
  const savedTheme = Progress.get("theme", null);
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.setAttribute("data-theme", savedTheme || (prefersDark ? "dark" : "light"));
  function toggleTheme() {
    const t = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", t);
    Progress.set("theme", t);
    document.dispatchEvent(new CustomEvent("themechange", { detail: t }));
  }
  function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

  // ---------------------------------------------------------- nav + footer
  const LOGO = `<svg class="logo-mark" viewBox="0 0 40 40" aria-hidden="true">
      <defs><linearGradient id="lg1" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#5b5bf7"/><stop offset="1" stop-color="#22c55e"/></linearGradient></defs>
      <rect x="1" y="1" width="38" height="38" rx="12" fill="url(#lg1)"/>
      <rect x="9" y="20" width="5" height="10" rx="1.5" fill="#fff" opacity=".85"/>
      <rect x="17.5" y="14" width="5" height="16" rx="1.5" fill="#fff" opacity=".92"/>
      <rect x="26" y="9" width="5" height="21" rx="1.5" fill="#fff"/>
      <path d="M28.5 9c-3-4 1-7 4-6-0.5 3-2 5-4 6z" fill="#bbf7d0"/></svg>`;

  function buildNav() {
    const page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    const links = [{ href: "index.html", short: "Home" }].concat(LEVELS.map(l => ({ href: l.href, short: l.short }))).concat([{ href: "glossary.html", short: "Glossary" }]);
    const nav = document.createElement("header");
    nav.className = "nav";
    nav.innerHTML = `<div class="container nav-inner">
        <a class="logo" href="index.html">${LOGO}<span>StockSprouts</span></a>
        <button class="icon-btn menu-btn" aria-label="Menu" aria-expanded="false">☰</button>
        <ul class="nav-links">${links.map(l => `<li><a href="${l.href}" class="${page === l.href || (page === "" && l.href === "index.html") ? "active" : ""}">${l.short}</a></li>`).join("")}</ul>
        <button class="icon-btn theme-btn" aria-label="Toggle dark mode" title="Toggle dark mode">🌓</button>
      </div>`;
    document.body.prepend(nav);
    nav.querySelector(".theme-btn").addEventListener("click", toggleTheme);
    const mb = nav.querySelector(".menu-btn"), ul = nav.querySelector(".nav-links");
    mb.addEventListener("click", () => { const o = ul.classList.toggle("open"); mb.setAttribute("aria-expanded", o); });

    const f = document.createElement("footer");
    f.innerHTML = `<div class="container">
      <p><strong>StockSprouts</strong> — learn the stock market from zero to pro, one sprout at a time 🌱</p>
      <p>Everything here is for education only. It is not financial advice. Prices and companies used in examples are made-up simulations.
      Real investing involves risk — you can lose money. Talk to a parent, guardian or licensed adviser before investing real money.</p>
      <p><a href="#" id="reset-progress">Reset my progress</a></p></div>`;
    document.body.appendChild(f);
    f.querySelector("#reset-progress").addEventListener("click", e => { e.preventDefault(); if (confirm("Erase all progress and quiz scores?")) Progress.reset(); });
  }

  // ---------------------------------------------------------- lessons (TOC + done buttons)
  function initLessons() {
    const level = document.body.dataset.level;
    if (!level) return;
    const lessons = [...document.querySelectorAll(".lesson[id]")];
    const toc = document.querySelector(".toc ol");
    if (toc) {
      toc.innerHTML = lessons.map(s => `<li><a href="#${s.id}" data-id="${s.id}">${s.dataset.title || s.querySelector("h2").textContent.replace(/^\d+/, "")}</a></li>`).join("");
    }
    function refresh() {
      lessons.forEach(s => {
        const a = toc && toc.querySelector(`a[data-id="${s.id}"]`);
        const d = Progress.isDone(level, s.id);
        if (a) a.classList.toggle("done", d);
        const b = s.querySelector(".done-btn");
        if (b) { b.classList.toggle("is-done", d); b.textContent = d ? "✓ Completed — nice work!" : "Mark lesson as complete"; }
      });
      const pb = document.querySelector("[data-level-progress]");
      if (pb) pb.textContent = Progress.levelPct(level) + "% complete";
    }
    lessons.forEach(s => {
      let b = s.querySelector(".done-btn");
      if (!b) { b = document.createElement("button"); b.className = "btn btn-ghost done-btn"; s.appendChild(b); }
      b.addEventListener("click", () => {
        const d = !Progress.isDone(level, s.id);
        Progress.setDone(level, s.id, d); refresh();
        if (d) { toast("Lesson complete! +1 🌱"); if (Progress.levelPct(level) === 100) confetti(); }
      });
    });
    refresh();
    if (toc && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(es => {
        es.forEach(e => {
          if (e.isIntersecting) {
            toc.querySelectorAll("a").forEach(a => a.classList.toggle("current", a.dataset.id === e.target.id));
          }
        });
      }, { rootMargin: "-40% 0px -55% 0px" });
      lessons.forEach(s => io.observe(s));
    }
  }

  // ---------------------------------------------------------- reveal animations
  function initReveal() {
    const els = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) { els.forEach(e => e.classList.add("in")); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .12 });
    els.forEach(e => io.observe(e));
  }

  // ---------------------------------------------------------- flip cards
  function initFlips() {
    document.querySelectorAll(".flip").forEach(f => {
      f.setAttribute("tabindex", "0");
      const t = () => f.classList.toggle("flipped");
      f.addEventListener("click", t);
      f.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); t(); } });
    });
  }

  // ---------------------------------------------------------- toast & confetti
  let toastEl, toastT;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "toast"; document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }
  function confetti() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let c = document.getElementById("confetti");
    if (!c) { c = document.createElement("canvas"); c.id = "confetti"; document.body.appendChild(c); }
    const ctx = c.getContext("2d"); c.width = innerWidth; c.height = innerHeight;
    const cols = ["#5b5bf7", "#22c55e", "#f59e0b", "#ef4444", "#0ea5e9", "#a855f7"];
    const ps = Array.from({ length: 160 }, () => ({
      x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .35, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4,
      r: Math.random() * 6 + 4, c: cols[Math.random() * cols.length | 0], a: Math.random() * 6, va: (Math.random() - .5) * .3
    }));
    let f = 0;
    (function tick() {
      ctx.clearRect(0, 0, c.width, c.height);
      ps.forEach(p => { p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore(); });
      if (++f < 180) requestAnimationFrame(tick); else ctx.clearRect(0, 0, c.width, c.height);
    })();
  }

  // ---------------------------------------------------------- quiz engine
  /* questions: [{q, opts:[...], a: index, why}] */
  function mountQuiz(el, questions, id, opts) {
    opts = opts || {};
    let i = 0, score = 0;
    const qs = opts.shuffle ? shuffle(questions.slice()) : questions;
    el.classList.add("widget", "quiz");
    function render() {
      if (i >= qs.length) return finish();
      const Q = qs[i];
      el.innerHTML = `<div class="widget-title">🧠 ${opts.title || "Quick Quiz"} <span class="chip">Question ${i + 1} / ${qs.length}</span></div>
        <div class="quiz-progress"><div style="width:${100 * i / qs.length}%"></div></div>
        <div class="quiz-q">${Q.q}</div>
        ${Q.html ? `<div style="margin-bottom:12px">${Q.html}</div>` : ""}
        <div class="quiz-opts">${Q.opts.map((o, k) => `<button class="quiz-opt" data-k="${k}">${String.fromCharCode(65 + k)}. ${o}</button>`).join("")}</div>
        <div class="quiz-explain"></div>
        <div class="quiz-foot"><span class="muted">Score: ${score}</span><button class="btn btn-primary btn-sm next" style="display:none">${i === qs.length - 1 ? "See results" : "Next →"}</button></div>`;
      if (Q.after) Q.after(el);
      el.querySelectorAll(".quiz-opt").forEach(b => b.addEventListener("click", () => {
        const k = +b.dataset.k, ok = k === Q.a;
        if (ok) score++;
        el.querySelectorAll(".quiz-opt").forEach(x => { x.disabled = true; if (+x.dataset.k === Q.a) x.classList.add("correct"); });
        if (!ok) b.classList.add("wrong");
        const ex = el.querySelector(".quiz-explain");
        ex.innerHTML = `<strong>${ok ? "✅ Correct!" : "❌ Not quite."}</strong> ${Q.why || ""}`; ex.classList.add("show");
        el.querySelector(".muted").textContent = "Score: " + score;
        el.querySelector(".next").style.display = "";
      }));
      el.querySelector(".next").addEventListener("click", () => { i++; render(); });
    }
    function finish() {
      const pct = score / qs.length;
      const stars = pct === 1 ? 3 : pct >= .7 ? 2 : pct >= .4 ? 1 : 0;
      if (id) Progress.setQuiz(id, score, qs.length);
      el.innerHTML = `<div class="widget-title">🏁 ${opts.title || "Quiz"} — results</div>
        <div class="center"><div class="stars">${"⭐".repeat(stars)}${"☆".repeat(3 - stars)}</div>
        <div class="big-num">${score} / ${qs.length}</div>
        <p>${stars === 3 ? "Perfect! You're a market master. 🏆" : stars === 2 ? "Great job! Review the misses and try again for 3 stars." : stars === 1 ? "Good start! Re-read the lesson and you'll nail it." : "No worries — every expert was once a beginner. Try again!"}</p>
        <button class="btn btn-primary retry">Try again ↻</button></div>`;
      el.querySelector(".retry").addEventListener("click", () => { i = 0; score = 0; if (opts.shuffle) shuffle(qs); render(); });
      if (stars === 3) confetti();
    }
    render();
  }

  // ---------------------------------------------------------- glossary
  const GLOSSARY = {
    "Stock": "A tiny piece of ownership in a company. Also called a share or equity.",
    "Share": "One unit of a company's stock. Own 1 share of a company with 100 shares and you own 1% of it.",
    "Shareholder": "A person or institution that owns at least one share of a company.",
    "Stock Exchange": "An organised marketplace where buyers and sellers trade shares, e.g. NYSE, NASDAQ, NSE, BSE, LSE, Tokyo SE.",
    "Broker": "A licensed company (often an app) that places your buy and sell orders on the exchange for you.",
    "IPO": "Initial Public Offering — the first time a private company sells shares to the public on an exchange.",
    "Market Cap": "Market capitalisation = share price × total shares. It tells you how big the company is in the market's eyes.",
    "Bull Market": "A period when prices are rising and people feel optimistic. Bulls attack by thrusting their horns UP.",
    "Bear Market": "A period when prices fall about 20% or more from a peak and people feel pessimistic. Bears swipe their paws DOWN.",
    "Index": "A basket of stocks tracked as one number to show how a market is doing, e.g. S&P 500, Nifty 50, Dow Jones, FTSE 100.",
    "ETF": "Exchange-Traded Fund — a basket of investments (often an index) that trades on an exchange like one stock.",
    "Mutual Fund": "A pool of money from many investors managed by a professional who buys a portfolio of investments.",
    "Dividend": "A share of the company's profit paid out in cash to shareholders, usually quarterly or yearly.",
    "Dividend Yield": "Annual dividend per share ÷ share price. A 3% yield pays $3 a year for every $100 invested.",
    "Bid": "The highest price a buyer is currently willing to pay.",
    "Ask": "The lowest price a seller is currently willing to accept. Also called the offer.",
    "Spread": "The gap between the bid and ask. Smaller spreads mean a more liquid, cheaper-to-trade stock.",
    "Liquidity": "How easily something can be bought or sold quickly without moving its price much.",
    "Volatility": "How much and how fast a price swings up and down. More volatility = bigger moves = more risk.",
    "Market Order": "An order to buy or sell immediately at the best available price.",
    "Limit Order": "An order to buy or sell only at a specific price or better.",
    "Stop-Loss": "An order that automatically sells if the price drops to a level you choose, limiting your loss.",
    "Portfolio": "The collection of all the investments you own.",
    "Diversification": "Spreading money across many different investments so one bad apple can't spoil the whole basket.",
    "Candlestick": "A chart symbol showing a period's Open, High, Low and Close. Green/hollow = closed up, red/filled = closed down.",
    "OHLC": "Open, High, Low, Close — the four key prices of any time period.",
    "Wick": "The thin lines above and below a candle body showing the highest and lowest prices reached. Also called shadow.",
    "Volume": "How many shares were traded in a period. High volume means lots of interest.",
    "Trend": "The general direction of price: uptrend (higher highs & higher lows), downtrend (lower highs & lower lows) or sideways.",
    "Support": "A price level where buying interest has repeatedly stopped a fall — like a floor.",
    "Resistance": "A price level where selling interest has repeatedly stopped a rise — like a ceiling.",
    "Breakout": "When price moves decisively through support or resistance, often with high volume.",
    "Moving Average": "The average closing price over the last N periods, drawn as a smooth line. SMA = simple, EMA = exponential.",
    "Golden Cross": "When a short moving average (often 50-day) crosses above a long one (often 200-day) — a bullish sign.",
    "Death Cross": "When a short moving average crosses below a long one — a bearish sign.",
    "RSI": "Relative Strength Index — a 0-100 momentum gauge. Above 70 is often called overbought, below 30 oversold.",
    "MACD": "Moving Average Convergence Divergence — the gap between the 12 and 26 EMAs, with a 9-EMA signal line. Shows momentum shifts.",
    "Bollinger Bands": "A moving average with bands 2 standard deviations above and below. Bands widen when volatility rises.",
    "Fibonacci Retracement": "Horizontal levels (23.6%, 38.2%, 50%, 61.8%, 78.6%) traders watch for pullbacks within a trend.",
    "Divergence": "When price and an indicator (like RSI) disagree, e.g. price makes a higher high but RSI makes a lower high.",
    "Revenue": "All the money a company brings in from selling its products or services. Also called sales or the 'top line'.",
    "Net Income": "Profit left after ALL expenses, interest and taxes. The 'bottom line'.",
    "EPS": "Earnings Per Share = net income ÷ number of shares.",
    "P/E Ratio": "Price-to-Earnings = share price ÷ EPS. How many dollars investors pay for $1 of yearly profit.",
    "P/B Ratio": "Price-to-Book = share price ÷ book value per share. Compares the price to the company's net assets.",
    "ROE": "Return on Equity = net income ÷ shareholders' equity. How well a company turns owners' money into profit.",
    "Debt-to-Equity": "Total debt ÷ shareholders' equity. Higher means the company relies more on borrowed money.",
    "Free Cash Flow": "Operating cash flow minus capital expenditure — real cash the business generates that it could return to owners.",
    "Balance Sheet": "A snapshot of what a company owns (assets), owes (liabilities) and what's left for owners (equity).",
    "Income Statement": "A report of revenue, costs and profit over a period (quarter or year). Also called the P&L.",
    "Cash Flow Statement": "A report showing cash moving in and out from operations, investing and financing.",
    "DCF": "Discounted Cash Flow — valuing a business by estimating future cash flows and discounting them back to today's money.",
    "Intrinsic Value": "What a business is truly worth based on its fundamentals, which can differ from its market price.",
    "Margin of Safety": "Buying well below your estimate of intrinsic value, so you're protected if you're wrong.",
    "Moat": "A lasting competitive advantage — brand, network effects, cost advantage, switching costs — that protects profits.",
    "Compounding": "Earning returns on your previous returns. Money growing on money, like a snowball rolling downhill.",
    "Risk-Reward Ratio": "Potential profit ÷ potential loss of a trade. 1:3 means risking $1 to try to make $3.",
    "Position Sizing": "Deciding how many shares to buy so that a losing trade only costs a small, planned slice of your account.",
    "Drawdown": "The drop from a portfolio's peak to its lowest point before a new peak.",
    "Option": "A contract giving the right, but not the obligation, to buy (call) or sell (put) at a set price before a date.",
    "Call Option": "The right to BUY a stock at the strike price. Profits when the stock rises above strike + premium.",
    "Put Option": "The right to SELL a stock at the strike price. Profits when the stock falls below strike − premium.",
    "Strike Price": "The fixed price at which an option lets you buy or sell the underlying stock.",
    "Premium": "The price paid to buy an option contract.",
    "Futures": "A contract obliging both sides to buy/sell an asset at a set price on a future date.",
    "Short Selling": "Borrowing shares to sell now, hoping to buy them back cheaper later. Losses can be unlimited.",
    "Leverage": "Using borrowed money to increase position size. Magnifies both gains AND losses.",
    "Margin": "Money borrowed from a broker to trade, or the deposit required to hold a leveraged position.",
    "Blue Chip": "A large, well-established, financially sound company with a long track record.",
    "Penny Stock": "A very low-priced, usually tiny and risky company stock, often easy to manipulate.",
    "Sector": "A group of companies in the same area of the economy, e.g. technology, healthcare, energy, banking.",
    "Inflation": "The general rise in prices over time, which shrinks what each dollar can buy.",
    "Interest Rate": "The cost of borrowing money, set heavily by central banks. Higher rates usually pressure stock valuations.",
    "Beta": "How much a stock moves relative to the market. Beta 1.5 ≈ moves 50% more than the market.",
    "Alpha": "Return above what would be expected for the risk taken — 'beating the market'.",
    "Dollar-Cost Averaging": "Investing a fixed amount at regular intervals regardless of price, so you buy more shares when prices are low.",
    "Stock Split": "Dividing each share into several cheaper ones. A 2-for-1 split turns 1 share at $100 into 2 at $50 — value unchanged.",
    "Buyback": "When a company buys its own shares from the market, reducing share count and raising EPS.",
    "Earnings Report": "The quarterly results a public company publishes, showing revenue, profit and guidance.",
    "FOMO": "Fear Of Missing Out — the emotional urge to jump into a rising stock without a plan.",
    "Paper Trading": "Practising trades with pretend money to learn without real risk.",
    "Head and Shoulders": "A reversal pattern: a peak (left shoulder), higher peak (head), lower peak (right shoulder) and a neckline.",
    "Double Top": "A bearish reversal pattern where price hits the same high twice and fails, forming an 'M'.",
    "Double Bottom": "A bullish reversal pattern where price hits the same low twice and bounces, forming a 'W'.",
    "Doji": "A candle where open and close are almost equal — a sign of indecision.",
    "Hammer": "A candle with a small body at the top and a long lower wick after a fall — buyers pushed back.",
    "Engulfing": "A two-candle pattern where the second body fully 'swallows' the first — a possible reversal.",
    "Gap": "When a stock opens noticeably above or below the previous close, leaving an empty space on the chart.",
    "Circuit Breaker": "An automatic trading halt triggered when a market or stock moves too far too fast.",
    "Large Cap": "A big company by market value (roughly over $10 billion in the US).",
    "Small Cap": "A smaller company by market value (roughly $300M–$2B in the US). Often more volatile.",
    "Growth Stock": "A company expected to grow earnings faster than average, usually reinvesting rather than paying dividends.",
    "Value Stock": "A stock that looks cheap compared with its fundamentals such as earnings or book value.",
    "PEG Ratio": "P/E divided by earnings growth rate. Around 1 is often considered fairly priced for its growth.",
    "Operating Margin": "Operating profit ÷ revenue. How many cents of each sales dollar remain after running the business.",
    "Current Ratio": "Current assets ÷ current liabilities. Above 1 means short-term bills can be covered.",
    "Implied Volatility": "The market's expectation of future volatility, baked into option prices.",
    "Hedging": "Taking a position to reduce the risk of another, like insurance for your portfolio.",
    "SIP": "Systematic Investment Plan: automatically investing a fixed amount every month (common term in India).",
    "NAV": "Net Asset Value: a fund's total assets minus liabilities, divided by its units. The per-unit price of a mutual fund.",
    "Expense Ratio": "The yearly fee a fund charges, as a % of your money. 1% a year on $10,000 = $100 a year.",
    "Index Fund": "A fund that simply copies an index like the S&P 500 or Nifty 50, usually with very low fees.",
    "Asset Allocation": "How you split money between asset classes such as stocks, bonds, cash and gold.",
    "Rebalancing": "Periodically selling what grew too big and buying what lagged, to return to your target mix.",
    "Bond": "A loan you make to a government or company in exchange for regular interest and your money back at maturity.",
    "Coupon": "The fixed interest a bond pays, as a % of its face value.",
    "Yield": "The return an investment pays as a % of its price. For bonds, the yield moves opposite to the price.",
    "Duration": "How sensitive a bond's price is to interest-rate changes. Longer duration = bigger price swings.",
    "Sharpe Ratio": "(Return − risk-free rate) ÷ volatility. Return earned per unit of risk.",
    "Max Drawdown": "The largest peak-to-trough fall of an investment before it recovered.",
    "Bonus Issue": "Free extra shares given to existing shareholders (e.g. 1:1). The price adjusts so total value is unchanged.",
    "Rights Issue": "An offer letting existing shareholders buy new shares, usually at a discount.",
    "Lock-up Period": "A period after an IPO when insiders can't sell. Its end can bring selling pressure.",
    "Scalping": "Ultra-short-term trading that aims to grab tiny profits many times a day.",
    "Day Trading": "Opening and closing trades within the same day, with nothing held overnight. Also called intraday.",
    "Swing Trading": "Holding trades for days to weeks to capture price 'swings'.",
    "ATR": "Average True Range: the average size of a period's price range, including gaps. A volatility measure.",
    "Stochastic": "An oscillator showing where the close sits within the recent high-low range (0–100).",
    "VWAP": "Volume-Weighted Average Price: the day's average price weighted by volume. An institutional benchmark.",
    "OBV": "On-Balance Volume: a running total adding volume on up days and subtracting it on down days.",
    "Supertrend": "A trend-following line placed a multiple of ATR away from price that flips on closes through it.",
    "Pivot Point": "A level calculated from the previous day's high, low and close (H+L+C)/3, with support/resistance levels around it.",
    "Backtest": "Testing a trading strategy's rules on historical data to see how it would have performed.",
    "Overfitting": "Tuning a strategy so closely to past data that it fails on new data.",
    "Trailing Stop": "A stop-loss that moves up with the price (for a long position) but never down.",
    "Straddle": "Buying a call and a put at the same strike. It profits from a big move in either direction.",
    "Iron Condor": "A four-option strategy that profits if a stock stays within a range, with capped risk.",
    "Profit Factor": "Gross profits ÷ gross losses of a trading system. Above 1 means it made money.",
    "Monte Carlo Simulation": "Running many random scenarios to see the range of possible outcomes, not just the average.",
    "Pump and Dump": "A scam where promoters hype a cheap stock to push its price up, then sell to the buyers they lured in."
  };

  function initGlossaryTips() {
    let pop;
    const terms = document.querySelectorAll(".gloss");
    terms.forEach(t => {
      const key = t.dataset.term || t.textContent.trim();
      const def = GLOSSARY[key];
      if (!def) return;
      t.classList.add("gloss-term"); t.setAttribute("tabindex", "0");
      const show = () => {
        if (!pop) { pop = document.createElement("div"); pop.className = "gloss-pop"; document.body.appendChild(pop); }
        pop.innerHTML = `<strong>${key}</strong><br>${def}`; pop.style.display = "block";
        const r = t.getBoundingClientRect();
        const w = Math.min(300, innerWidth - 24);
        pop.style.maxWidth = w + "px";
        let left = r.left + scrollX; if (left + w > scrollX + innerWidth - 12) left = scrollX + innerWidth - 12 - w;
        pop.style.left = Math.max(12, left) + "px"; pop.style.top = (r.bottom + scrollY + 8) + "px";
      };
      const hide = () => { if (pop) pop.style.display = "none"; };
      t.addEventListener("mouseenter", show); t.addEventListener("mouseleave", hide);
      t.addEventListener("focus", show); t.addEventListener("blur", hide);
      t.addEventListener("click", e => { e.stopPropagation(); show(); });
    });
    document.addEventListener("click", () => { if (pop) pop.style.display = "none"; });
  }

  // ---------------------------------------------------------- maths
  function rng(seed) { // mulberry32
    let a = seed >>> 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function gauss(r) { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* Generate OHLCV candles.
     opts: {n, seed, start, drift, vol, path: optional array of target closes (shape)} */
  function genCandles(opts) {
    const o = Object.assign({ n: 120, seed: 7, start: 100, drift: 0.0005, vol: 0.018 }, opts);
    const r = rng(o.seed);
    const out = [];
    let price = o.start;
    for (let i = 0; i < o.n; i++) {
      const open = price;
      let close;
      if (o.path) {
        const target = o.path[i];
        close = target * (1 + gauss(r) * o.vol * 0.8);
      } else {
        close = open * Math.exp(o.drift + gauss(r) * o.vol);
      }
      const span = Math.abs(close - open) + open * o.vol * (0.3 + r() * 0.9);
      const high = Math.max(open, close) + span * r() * 0.6;
      const low = Math.min(open, close) - span * r() * 0.6;
      const volume = Math.round((800 + r() * 1200) * (1 + Math.abs(close - open) / open / o.vol));
      out.push({ o: open, h: high, l: low, c: close, v: volume, t: i });
      price = close;
    }
    return out;
  }
  /* build a price path by linear interpolation of anchor points [[i, price], ...] */
  function shapePath(n, anchors) {
    const p = new Array(n);
    for (let k = 0; k < anchors.length - 1; k++) {
      const [i0, p0] = anchors[k], [i1, p1] = anchors[k + 1];
      for (let i = i0; i <= i1 && i < n; i++) p[i] = p0 + (p1 - p0) * (i - i0) / Math.max(1, i1 - i0);
    }
    for (let i = 0; i < n; i++) if (p[i] === undefined) p[i] = p[i - 1];
    return p;
  }

  const TA = {
    sma(vals, n) { const out = []; let s = 0; for (let i = 0; i < vals.length; i++) { s += vals[i]; if (i >= n) s -= vals[i - n]; out.push(i >= n - 1 ? s / n : null); } return out; },
    ema(vals, n) { const out = []; const k = 2 / (n + 1); let e = null; for (let i = 0; i < vals.length; i++) { if (vals[i] == null) { out.push(null); continue; } e = e == null ? vals[i] : vals[i] * k + e * (1 - k); out.push(i >= n - 1 ? e : null); } return out; },
    rsi(vals, n) {
      n = n || 14; const out = [null]; let g = 0, l = 0;
      for (let i = 1; i < vals.length; i++) {
        const d = vals[i] - vals[i - 1];
        const up = Math.max(d, 0), dn = Math.max(-d, 0);
        if (i <= n) { g += up; l += dn; if (i === n) { g /= n; l /= n; out.push(l === 0 ? 100 : 100 - 100 / (1 + g / l)); } else out.push(null); }
        else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; out.push(l === 0 ? 100 : 100 - 100 / (1 + g / l)); }
      }
      return out;
    },
    macd(vals, f, s, sig) {
      f = f || 12; s = s || 26; sig = sig || 9;
      const ef = TA.ema(vals, f), es = TA.ema(vals, s);
      const line = vals.map((_, i) => ef[i] != null && es[i] != null ? ef[i] - es[i] : null);
      const firstIdx = line.findIndex(x => x != null);
      const sigRaw = TA.ema(line.slice(firstIdx), sig);
      const signal = line.map((_, i) => i < firstIdx ? null : sigRaw[i - firstIdx]);
      const hist = line.map((v, i) => v != null && signal[i] != null ? v - signal[i] : null);
      return { line, signal, hist };
    },
    atr(data, n) {
      n = n || 14; const out = []; let a = null;
      data.forEach((d, i) => {
        const tr = i ? Math.max(d.h - d.l, Math.abs(d.h - data[i - 1].c), Math.abs(d.l - data[i - 1].c)) : d.h - d.l;
        a = a == null ? tr : (a * (n - 1) + tr) / n; out.push(i >= n - 1 ? a : null);
      });
      return out;
    },
    stoch(data, n, s) {
      n = n || 14; s = s || 3; const k = data.map((d, i) => {
        if (i < n - 1) return null; const w = data.slice(i - n + 1, i + 1);
        const hh = Math.max(...w.map(x => x.h)), ll = Math.min(...w.map(x => x.l)); return hh === ll ? 50 : (d.c - ll) / (hh - ll) * 100;
      });
      const dl = k.map((_, i) => { if (i < n + s - 2) return null; let t = 0; for (let j = i - s + 1; j <= i; j++) t += k[j]; return t / s; });
      return { k, d: dl };
    },
    vwap(data, session) {
      session = session || 1e9; let pv = 0, v = 0;
      return data.map((d, i) => { if (i % session === 0) { pv = 0; v = 0; } const tp = (d.h + d.l + d.c) / 3; pv += tp * d.v; v += d.v; return pv / v; });
    },
    obv(data) { let o = 0; return data.map((d, i) => { if (i) o += d.c > data[i - 1].c ? d.v : d.c < data[i - 1].c ? -d.v : 0; return o; }); },
    supertrend(data, n, m) {
      n = n || 10; m = m || 3; const a = TA.atr(data, n); const out = []; const dir = [];
      let fu = null, fl = null, tr = 1;
      data.forEach((d, i) => {
        if (a[i] == null) { out.push(null); dir.push(null); return; }
        const mid = (d.h + d.l) / 2, bu = mid + m * a[i], bl = mid - m * a[i];
        const pc = data[i - 1].c;
        fu = fu == null || bu < fu || pc > fu ? bu : fu;
        fl = fl == null || bl > fl || pc < fl ? bl : fl;
        if (tr === 1 && d.c < fl) tr = -1; else if (tr === -1 && d.c > fu) tr = 1;
        out.push(tr === 1 ? fl : fu); dir.push(tr);
      });
      return { line: out, dir };
    },
    bollinger(vals, n, k) {
      n = n || 20; k = k || 2; const mid = TA.sma(vals, n);
      const up = [], lo = [];
      for (let i = 0; i < vals.length; i++) {
        if (mid[i] == null) { up.push(null); lo.push(null); continue; }
        let s = 0; for (let j = i - n + 1; j <= i; j++) s += (vals[j] - mid[i]) ** 2;
        const sd = Math.sqrt(s / n); up.push(mid[i] + k * sd); lo.push(mid[i] - k * sd);
      }
      return { mid, up, lo };
    }
  };

  function fmt(n, d) { d = d === undefined ? 2 : d; return Number(n).toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function money(n, d) { return (n < 0 ? "-$" : "$") + fmt(Math.abs(n), d === undefined ? 2 : d); }
  function bindRange(input, fn) {
    const out = input.parentElement.querySelector("output");
    const h = () => { if (out) out.textContent = input.dataset.fmt ? input.dataset.fmt.replace("{}", input.value) : input.value; fn && fn(+input.value); };
    input.addEventListener("input", h); h();
  }

  // ---------------------------------------------------------- boot
  window.SS = { LEVELS, Progress, toast, confetti, mountQuiz, GLOSSARY, rng, gauss, shuffle, genCandles, shapePath, TA, fmt, money, cssVar, bindRange };
  document.addEventListener("DOMContentLoaded", () => {
    buildNav(); initLessons(); initReveal(); initFlips(); initGlossaryTips();
  });
})();

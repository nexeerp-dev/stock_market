# 🌱 StockSprouts — learn the stock market, from lemonade stand to pro

An interactive, kid-friendly website that teaches the stock market from the basics through advanced technical analysis, fundamental analysis, risk management and options. It has 3D animations, live charts, games, quizzes and a paper-trading simulator.

## What's inside

| Page | Contents |
|---|---|
| `index.html` | 3D Three.js "candlestick city" hero, learning path with progress rings, live demo chart |
| `basics.html` · Level 1 | What a stock is (ownership pizza slicer), IPOs, exchanges, supply & demand crowd simulator with order book, bulls & bears, build-your-own index, order-type playground, investor-vs-trader drag & drop |
| `charts.html` · Level 2 | Chart-type switcher, build-a-candle tool, timeframe zoom, volume, 20 single- and multi-candle patterns |
| `technical.html` · Level 3 | Click-to-draw trendlines, support/resistance finder, MA lab with golden/death crosses, RSI, MACD, Bollinger Bands, 7 chart patterns, Fibonacci tool, divergence, confluence scorecard |
| `fundamental.html` · Level 4 | Profit waterfall, balance-sheet builder, free-cash-flow calculator, ratio health check, valuation game, DCF calculator, moats, dividend-reinvestment (DRIP) chart, red-flag game |
| `advanced.html` · Level 5 | 3D compounding machine, Rule of 72, risk–reward and expectancy, position sizing, 3D diversification "solar system", options payoff builder, leverage simulator, market cycles and DCA, behavioural biases, emotion cycle, printable investing plan |
| `investing.html` · Level 6 | Risk–return map of asset classes, mutual funds vs index funds vs ETFs (fee-drag chart), SIP / step-up SIP calculator, bond price–yield seesaw, allocation builder, rebalancing simulator, investing styles (Graham, Buffett, Lynch, Bogle…), corporate actions (splits, bonus, dividends, rights) and IPOs, risk metrics (Sharpe, beta, drawdown), inflation, goals and tax basics |
| `trading.html` · Level 7 | Trading styles and a style finder, sessions, gaps and circuit breakers, Stochastic, ATR, VWAP, OBV and Supertrend, pivot points, 5 strategy cards (breakout, pullback, mean reversion, ORB, gap-and-go), a **strategy backtester** with a 30-market robustness test, trailing and ATR stops, a multi-leg options builder priced with Black–Scholes (spreads, straddle, strangle, iron condor, butterfly), Monte Carlo risk simulation, algo trading, scam safety and a pre-trade checklist |
| `practice.html` | Paper-trading simulator (indicators, stop-loss, news events, buy-and-hold benchmark), name-that-pattern game, up-or-down prediction game, 26-question final exam with a certificate |
| `glossary.html` | About 130 searchable terms plus flashcards; terms are also tooltips across the site |

Every lesson has an **"Explain it like I'm 10"** box and a **"Pro note"** box. Each level ends with a quiz. Progress, quiz scores and the theme are saved in the browser's `localStorage`.

## Run it

It's a static site with no build step. Serve the folder with any web server:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

It can also be deployed as-is to GitHub Pages, Netlify or Vercel.

## Tech

- Plain HTML, CSS and JavaScript. There is no framework.
- [Three.js r128](https://threejs.org/) (from cdnjs) for the 3D scenes.
- A custom canvas chart engine (`js/chart.js`) for candlesticks, OHLC, line and area charts, volume, SMA/EMA, Bollinger Bands, RSI and MACD panes, markers, zones and a crosshair tooltip.
- Indicator maths and seeded random market generators are in `js/common.js`.
- Light and dark themes, a responsive layout, and support for `prefers-reduced-motion`.

## Disclaimer

This site is for education only and is not financial advice. All companies and prices are simulated.

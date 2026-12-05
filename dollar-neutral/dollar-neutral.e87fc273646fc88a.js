/* Saved dollar-neutral research views, using the existing backtest explorer components. */
"use strict";

(() => {
  const aggregate = document.querySelector('meta[name="portfolio-edition"]')?.content === "public-summary";
  const comparisonSeries = [
    {key:"net", label:"Setting 1", color:"#087f70", width:2.5},
    {key:"twin", label:"Quant-only twin", color:"#8ca1b6", width:1.8},
    {key:"other", label:"Setting 2", color:"#bd813f", width:1.5},
  ];
  const table = (labels, rows) =>
    `<div class="table-wrap"><table class="data-table"><thead><tr>${labels.map(l=>`<th>${esc(l)}</th>`).join("")}</tr></thead><tbody>${
      rows.map(row=>`<tr${row.selected ? ' class="selected"' : ""}>${row.cells.map(cell=>`<td>${esc(cell)}</td>`).join("")}</tr>`).join("")
    }</tbody></table></div>`;
  const pill = (value) => value === "projected" ? "Gaussian gate" :
    value === "forced" ? "Forced by limits" : value === "bypassed" ? "Initial allocation" : value;
  const reportLink = '<a class="button" href="files/backtest_report.html" target="_blank" rel="noopener">View report ↗</a>';
  const legend = series => `<div class="chart-footer"><span class="legend">${series.map(s=>`<span><i style="background:${s.color}"></i>${esc(s.label)}</span>`).join("")}</span></div>`;

  function alternativeOverview() {
    const start = S.first_valuation, last = new Date(S.last_valuation + "T00:00:00Z");
    if (state.range === "1Y") last.setUTCFullYear(last.getUTCFullYear() - 1);
    if (state.range === "YTD") last.setUTCMonth(0, 1);
    const rows = state.range === "ALL" ? P.curves : P.curves.filter(row=>row.date >= last.toISOString().slice(0,10));
    const range = `<div class="segmented" aria-label="Chart period">${["ALL","1Y","YTD"].map(value=>
      `<button class="${state.range === value ? "active" : ""}" data-range="${value}" aria-pressed="${state.range === value}">${value}</button>`).join("")}</div>`;
    const growth = panel("Growth of $100", "Net NAV after trading and borrow expenses. All series begin at $100.",
      lineChart(rows,comparisonSeries,{title:"Growth of $100 across three research runs"}) + legend(comparisonSeries),range,false);
    const mix = S.long_nav / S.gross_exposure * 100;
    const book = panel("Portfolio at a glance", `At ${date(S.last_valuation)}`,
      `<p class="caption">ENDING NET ASSET VALUE</p><div class="capital">${money(S.ending_nav)}</div>
       <p class="caption">${money(S.initial_nav)} initial capital</p>
       <div class="exposure-bar"><span class="long" style="width:${mix}%"></span><span class="short" style="width:${100-mix}%"></span></div>
       ${fact(`${S.long_count} long stocks`,pct(S.long_nav,1))}
       ${fact(`${S.short_count} short stocks`,pct(-S.short_nav,1))}
       ${fact(`${S.hedge_count} short index ETFs`,pct(-S.hedge_nav,1))}
       ${fact("Gross / net exposure",`${pct(S.gross_exposure,1)} / ${pct(S.net_exposure,1)}`)}
       <p class="caption">Positions can drift from the 100% / −50% / −50% targets between rebalances.</p>`);
    const attribution = panel("Where the return came from", "Cumulative contributions as a percentage of initial NAV.",
      Object.entries(P.legs).map(([name,value])=>fact(esc(name),`<span class="${tone(value)}">${signed(value / S.initial_nav)}</span>`)).join("")
      + fact("Net total return",signed(S.net_total_return))
      + '<p class="caption"><a class="link" href="#risk?section=costs">View costs already included ↗</a></p>');
    const comparison = table(["Research setup","Net CAGR","Net vol.","Max drawdown","2016–21 CAGR","2022–26 CAGR"],
      P.comparison.map(row=>({cells:[row.label,pct(row.cagr),pct(row.vol),pct(row.max_drawdown),pct(row.train_cagr),pct(row.test_cagr)]})));
    $("#main").innerHTML =
      heading("Dollar-neutral 15M", `Option 1, setting 1 · ${date(start)} – ${date(S.last_valuation)} · USD`,
        reportLink + download("backtest-records.zip","Download records ↓","button primary"))
      + `<div class="metrics">${metric("Net annual return",pct(S.net_cagr),"CAGR after costs",true,tone(S.net_cagr))}
        ${metric("Net total return",signed(S.net_total_return),"Since inception")}
        ${metric("Max drawdown",pct(S.daily_max_drawdown),"Net NAV, daily")}
        ${metric("Annualized volatility",pct(S.net_volatility),"Net daily returns")}</div>`
      + `<div class="two-col">${growth}${book}</div>`
      + `<div class="two-col">${panel("Monthly net returns","Select a month to inspect",heatmap(),"",false)}${attribution}</div>`
      + panel("Notebook comparisons","Setting 1, its untilted twin, and the heavier-short-tilt setting.",comparison,download("comparison_metrics.csv","CSV ↓"),false);
    $$("[data-range]").forEach(button=>button.onclick=()=>{state.range=button.dataset.range;alternativeOverview();});
    $$("[data-month]").forEach(button=>button.onclick=()=>{state.month=button.dataset.month;location.hash="performance";});
    bindChart("nav-chart",rows,comparisonSeries);
  }

  function alternativePerformance() {
    const rows = P.monthly;
    const series = [{key:"month_end_drawdown_net",label:"Net drawdown",color:"#b2534e",fill:"#b2534e12"}];
    const cells = [...rows].reverse().map(row=>({selected:state.month === row.month,cells:[
      row.month + (row.final_month_partial ? " (partial)" : ""), signed(row.return_net),
      pct(row.month_end_drawdown_net), signed(row.long_pnl), signed(row.short_pnl),
      signed(row.hedge_pnl), signed(row.costs_net), `${row.two_way_turnover_nav.toFixed(2)}×`]}));
    const years = Object.keys(R.stats.calendar_year_returns).map(year=>({cells:[
      year + (year === S.last_valuation.slice(0,4) ? " (partial)" : ""),
      signed(R.stats.calendar_year_returns[year]), pct(R.stats.calendar_year_vol[year])]}));
    $("#main").innerHTML = heading("Performance, month by month.",
      "Calendar returns, month-end drawdown and contributions from all three books.",download("monthly_performance.csv"))
      + panel("Monthly drawdown","Distance below the running month-end NAV peak.",
        lineChart(rows,series,{percent:true,id:"drawdown-chart",baseline:0}),"",false)
      + panel("Monthly record","Contributions are divided by each month’s opening NAV.",
        table(["Month","Net return","Drawdown","Long stocks","Short stocks","Short ETFs","Net costs","Turnover"],cells),"",false)
      + panel("Calendar-year record","The final year is shown through the last saved session.",
        table(["Year","Net return","Annualized volatility"],years),"",false);
    bindChart("drawdown-chart",rows,series,true);
  }

  async function alternativeDistribution(viewToken) {
    const rows = await load("distribution");
    if (state.view !== viewToken) return;
    const accepted = rows.filter(row=>row.executed).length;
    const selected = rows.find(row=>row.decision_date === state.distributionDate) ?? rows.at(-1);
    $("#main").innerHTML = heading("Six-month return projections",
      "Paired Gaussian Monte Carlo for month-end decisions evaluated by the gate.",download("gate_projections.csv"))
      + `<div class="metrics">${metric("Gate evaluations",num(rows.length),"Forecast horizon of 126 trading sessions",true)}
        ${metric("Proposals accepted",num(accepted),"Higher expected return or Sharpe")}
        ${metric("Acceptance rate",pct(accepted/rows.length,1),"Among decisions evaluated by the gate")}
        ${metric("Draws per decision",num(selected.simulations),"Paired simulated paths")}</div>`
      + panel("Keep the book or rebalance", "Choose a decision date to see the saved projection.",
        `<div class="distribution-controls"><div class="actions"><button class="small" id="gate-prev">← Previous</button>
          <label>Decision date<select id="gate-date">${[...rows].reverse().map(row=>option(row.decision_date,date(row.decision_date),row===selected)).join("")}</select></label>
          <button class="small" id="gate-next">Next →</button></div><span id="gate-status" class="badge"></span></div>
          <div id="gate-comparison"></div>`)
      + `<div class="note-box">The charts show the exact saved expected returns and simulated volatility. The horizontal bars span one standard deviation around each mean. The saved run includes paired benefit percentiles but does not retain individual return paths. The initial allocation and forced rebalances bypassed the gate.</div>`;
    const select = $("#gate-date");
    const previous = $("#gate-prev"), next = $("#gate-next");
    function render() {
      const index = rows.findIndex(row=>row.decision_date === select.value), row = rows[index];
      state.distributionDate = row.decision_date;
      previous.disabled = index === 0; next.disabled = index === rows.length - 1;
      $("#gate-status").textContent = row.executed ? "Accepted" : "Rejected";
      $("#gate-status").classList.toggle("warn",!row.executed);
      const books = [
        {label:"Keep existing book",mean:row.mean_before,vol:row.vol_before,color:"#7891a5"},
        {label:"Proposed rebalance",mean:row.mean_after,vol:row.vol_after,color:"#087f70"},
      ];
      const min = Math.min(0,...books.map(b=>b.mean-b.vol)), max = Math.max(0,...books.map(b=>b.mean+b.vol));
      const x = value => 170 + (value-min)/(max-min || 1)*595;
      const svg = `<div class="chart distribution-chart"><svg viewBox="0 0 815 150" role="img"
        aria-label="Saved expected returns and one standard deviation for the current and proposed portfolios">
        <line x1="${x(0)}" x2="${x(0)}" y1="20" y2="110" class="grid"/>
        ${books.map((b,i)=>{const y=45+i*53;return `<text x="8" y="${y+5}">${esc(b.label)}</text>
          <line x1="${x(b.mean-b.vol)}" x2="${x(b.mean+b.vol)}" y1="${y}" y2="${y}" stroke="${b.color}" stroke-width="5" stroke-linecap="round"/>
          <circle cx="${x(b.mean)}" cy="${y}" r="8" fill="${b.color}" stroke="white" stroke-width="2"/>
          <text x="${x(b.mean)}" y="${y-12}" text-anchor="middle">${signed(b.mean)}</text>`;}).join("")}
        <text x="${x(min)}" y="140" text-anchor="middle">${pct(min,1)}</text>
        <text x="${x(max)}" y="140" text-anchor="middle">${pct(max,1)}</text></svg></div>`;
      const change = row.mean_after - row.mean_before;
      $("#gate-comparison").innerHTML = svg + table(["Measure","Keep","Proposed","Change"],[
        {cells:["Expected return",pct(row.mean_before),pct(row.mean_after),signed(change)]},
        {cells:["Projected volatility",pct(row.vol_before),pct(row.vol_after),signed(row.vol_after-row.vol_before)]},
        {cells:["Projected Sharpe",row.sharpe_before.toFixed(2),row.sharpe_after.toFixed(2),(row.sharpe_after-row.sharpe_before).toFixed(2)]},
      ]) + `<div class="details-grid">${fact("Expected return shift",`<span class="${tone(change)}">${change>0 ? "Improved" : change<0 ? "Deteriorated" : "Unchanged"} · ${signed(change)}</span>`)}
        ${fact("Probability of better return",pct(row.probability_improvement,1))}
        ${fact("Paired benefit, 5th to 95th percentile",`${signed(row.benefit_p05)} to ${signed(row.benefit_p95)}`)}
        ${fact("Estimated proposal trading cost",pct(row.est_cost_nav))}
        ${fact("Gate decision",row.executed ? row.rule === "mean" ? "Higher expected return" : "Higher Sharpe" : "Proposal did not pass")}</div>`;
    }
    select.onchange = render;
    previous.onclick = ()=>{select.selectedIndex++;render();};
    next.onclick = ()=>{select.selectedIndex--;render();};
    render();
  }

  async function alternativeExecution(viewToken) {
    const rows = await load("execution");
    if (state.view !== viewToken) return;
    const selected = rows.find(row=>[row.decision_date,row.execution_date].includes(state.executionDate)) ?? rows.at(-1);
    $("#main").innerHTML = heading("Rebalance decision history",
      "Saved month-end decisions and their simulated execution outcomes.",download("decisions.csv"))
      + `<div class="metrics">${metric("Decisions",num(S.decision_count),"Scheduled month-end reviews",true)}
        ${metric("Executed",num(S.execution_count),"Initial, forced and gate-approved")}
        ${metric("Forced",num(R.stats.decisions.forced),"Book weights or concentration limits")}
        ${metric("Fills",num(S.trade_count),"Across all executed rebalances")}</div>`
      + panel("Inspect a decision","Use the date selector to see the proposal and its outcome.",
        `<div class="filters"><label>Decision date<select id="decision-date">${[...rows].reverse().map(row=>option(row.decision_date,date(row.decision_date),row===selected)).join("")}</select></label></div>
        <div id="decision-summary"></div>`,download("decisions_detail.jsonl","Decision details ↓"))
      + panel("Decision ledger","All scheduled decisions include a status and a trade outcome.",
        table(["Decision","Executed on","Process","Outcome","Fills","Trading cost / NAV"],[...rows].reverse().map(row=>({cells:[
          row.decision_date,row.executed ? row.execution_date : "—",pill(row.status),row.executed ? "Executed" : "Held",
          row.n_trades ?? 0,pct(row.actual_cost_nav)]}))),"",false);
    function render() {
      const row = rows.find(record=>record.decision_date === $("#decision-date").value);
      state.executionDate = row.decision_date;
      $("#decision-summary").innerHTML = `<div class="details-grid">${fact("Process",esc(pill(row.status)))}
        ${fact("Executed",row.executed ? esc(row.execution_date) : "Held existing book")}
        ${fact("Forced reasons",esc(row.forced_reasons?.replaceAll("_"," ") || "—"))}
        ${fact("Optimizer outcome",esc(row.optimizer_status || "—"))}
        ${fact("Two-way turnover",pct(row.executed_turnover_nav))}
        ${fact("Trading cost / NAV",pct(row.actual_cost_nav))}</div>
        ${row.status === "projected" ? `<p><a class="link" href="#distribution?date=${esc(row.decision_date)}">View Gaussian comparison ↗</a></p>` : ""}`;
    }
    $("#decision-date").onchange = render; render();
  }

  function exposurePanels() {
    return `<div class="two-col equal">${panel("Sector concentration","Stock weights as a share of latest NAV.",
      table(["Sector","Long stocks","Short stocks"],R.sectors.map(row=>({cells:[
        row.sector,pct(row.long,1),pct(row.short,1)]}))),"",false)}
      ${panel("Regional exposure","Latest signed NAV weights across all books.",
        table(["Region","Long stocks","Short stocks","Short ETFs","Net"],R.regions.map(row=>({cells:[
          row.region.replaceAll("_"," "),pct(row.long,1),pct(row.short,1),pct(row.hedge,1),pct(row.long+row.short+row.hedge,1)]}))),"",false)}</div>`;
  }

  function aggregateHoldings() {
    $("#main").innerHTML = heading("Holdings exposure",
      `Book, sector and regional weights as of ${date(S.last_valuation)}.`,download("exposures.json","Exposure data ↓"))
      + `<div class="metrics">${metric("Long stocks",num(S.long_count),pct(S.long_nav,1) + " of NAV",true)}
        ${metric("Short stocks",num(S.short_count),pct(-S.short_nav,1) + " of NAV")}
        ${metric("Short index ETFs",num(S.hedge_count),pct(-S.hedge_nav,1) + " of NAV")}
        ${metric("Net exposure",pct(S.net_exposure,1),"Share of NAV")}</div>`
      + exposurePanels();
  }

  function aggregateTrades() {
    $("#main").innerHTML = heading("Trading activity",
      "Aggregate turnover and expenses from the saved backtest.",download("monthly_performance.csv","Monthly CSV ↓"))
      + `<div class="metrics">${metric("Simulated fills",num(S.trade_count),"All executed rebalances",true)}
        ${metric("Turnover",`${S.turnover.toFixed(2)}×`,"Cumulative two-way turnover")}
        ${metric("Trading & brokerage",money(S.transaction_cost),"Already included in net returns")}
        ${metric("Borrow costs",money(S.borrow_cost),"Stocks and index ETFs")}</div>`
      + panel("Monthly turnover","Traded notional as a multiple of NAV, counting buys and sells.",
        table(["Month","Two-way turnover","Net cost contribution"],[...P.monthly].reverse().map(row=>({cells:[
          row.month,`${row.two_way_turnover_nav.toFixed(2)}×`,signed(row.costs_net)]}))),"",false);
  }

  function aggregateExecution() {
    const status = R.stats.decisions;
    $("#main").innerHTML = heading("Rebalance outcomes",
      "Month-end decisions, including the initial allocation, limit breaches and Gaussian gate reviews.")
      + `<div class="metrics">${metric("Decisions",num(S.decision_count),"Scheduled month-end reviews",true)}
        ${metric("Executed",num(S.execution_count),"Initial, forced and gate-approved")}
        ${metric("Forced",num(status.forced),"Book weights or concentration limits")}
        ${metric("Gate acceptance",pct(status.gate_accept_rate,1),`${status.gate_evaluations} evaluated proposals`)}</div>`
      + panel("Decision types","Counts across the entire backtest.",
        table(["Process","Decisions"],Object.entries(status.by_status).map(([key,count])=>({cells:[pill(key),num(count)]}))),
        '<a class="button" href="#distribution">View gate results ↗</a>',false);
  }

  function alternativeRisk() {
    const opt = R.strategy.optimizer, reb = R.strategy.rebalance, sel = R.strategy.selection;
    const period = R.stats.full;
    const windows = Object.entries(R.stats.drawdown_windows).map(([name,row])=>({cells:[
      name, `${row.start} to ${row.end}`, signed(row.return), pct(row.max_drawdown), row.sessions]}));
    $("#main").innerHTML = heading("Risk & methodology",
      "Realized risk, exposure, costs and construction settings for the saved USD book.",download("metrics.json","Risk metrics ↓"))
      + `<div class="metrics">${metric("Daily max drawdown",pct(S.daily_max_drawdown),"Net NAV",true)}
        ${metric("Annualized volatility",pct(S.net_volatility),"Net daily returns")}
        ${metric("Peak 252-session volatility",pct(S.rolling_vol),"Highest annualized volatility over a rolling window")}
        ${metric("Annualized Sharpe",S.net_sharpe.toFixed(2),"Net excess returns")}</div>`
      + panel("Maximum drawdown","Peak, trough and recovery date from the saved daily NAV.",
        `<div class="details-grid">${fact("Peak",date(period.max_drawdown_peak))}
        ${fact("Trough",date(period.max_drawdown_trough))}
        ${fact("Recovery",period.max_drawdown_recovery ? date(period.max_drawdown_recovery) : "Open")}</div>`)
      + exposurePanels()
      + panel("Stress windows","Realized net results in the windows recorded by the research run.",
        table(["Window","Dates","Return","Max drawdown","Sessions"],windows),"",false)
      + panel("Costs included in net results","Cumulative USD amounts from the ledger.",
        `<div class="details-grid">${Object.entries({
          "Commission":R.costs.commission,"Exchange and regulatory fees":R.costs.exchange_fees,
          "Transaction taxes":R.costs.taxes,"FX conversion":R.costs.fx,"Spread and impact":R.costs.impact,
          "Total trading and brokerage":R.costs.trading_cost,"Borrow on stocks and ETFs":R.costs.borrow,
          "Cash interest credit":R.costs.cash_interest}).map(([k,v])=>fact(k,money(v))).join("")}</div>`,
        "",true,"costs-included")
      + panel("How this portfolio is constructed","Settings from the registered Option 1, setting 1 run.",
        `<div class="details-grid">${fact("Stocks",`${sel.n_long} long / ${sel.n_short} short`)}
        ${fact("Target books",`${pct(opt.long_nav,0)} / ${pct(-opt.short_stock_nav,0)} / ${pct(-opt.short_index_nav,0)} of NAV`)}
        ${fact("Regional index ETFs",aggregate ? "United States, Western Europe, Japan and Hong Kong" : esc(Object.values(R.strategy.hedges.symbols).join(", ")))}
        ${fact("Risk caps",`${pct(opt.max_name_frac_of_book,0)} per name / ${pct(opt.max_sector_frac_of_book,0)} per sector of its stock book`)}
        ${fact("Factor model","Regional Fama–French large-stock factors and momentum")}
        ${fact("Optimizer","Grinold expected returns, Ledoit–Wolf covariance")}
        ${fact("Risk aversion",opt.risk_aversion)}${fact("List score tilts","+1 long / −2 short")}
        ${fact("Review","Month-end; risk-limit breaches force execution")}
        ${fact("Decision gate",`${reb.gate_horizon} sessions · expected return or Sharpe`)}</div>
        <p class="note">The report reconciles daily NAV and trading costs against the saved records.
        All ${num(R.checks.executed_allocations_checked)} executed rebalances pass the saved allocation checks.</p>`,
        aggregate ? "" : download("config.json","Resolved settings ↓"))
      + panel("Research assumptions","Coverage, financing and validation.",
        `<ul class="assumptions">${R.assumptions.map(item=>`<li>${esc(item)}</li>`).join("")}</ul>
        <p class="run-id">${esc(S.run_id)}</p>`);
  }

  globalThis.portfolioAlternateReport = {
    holdingsSnapshots:true,
    fileNote:aggregate ? "Includes portfolio-level NAV, performance, exposures, costs, gate statistics and validation checks."
      : "Includes the registered run, notebook, all saved holdings snapshots, trades, rebalance decisions, validation checks and related comparisons.",
    tradeCostMetric:()=>metric("Cost model","IBKR","Commission, fees, taxes, FX and market impact"),
    views:{overview:alternativeOverview,performance:alternativePerformance,risk:alternativeRisk,
      distribution:alternativeDistribution,execution:aggregate ? aggregateExecution : alternativeExecution,
      ...(aggregate ? {holdings:aggregateHoldings,trades:aggregateTrades} : {})},
  };
  document.querySelector(".setup-switch").addEventListener("click",event=>{
    event.currentTarget.hash = location.hash || "#overview";
  });
})();

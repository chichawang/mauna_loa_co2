/* ==========================================================================
   Mauna Loa CO₂ Observatory Dashboard — Pure Vanilla JS (Offline + Live)
   Implements NOAA mlo.html / weekly.html averaging & 7-year deseasonalization
   plus OLS Polynomial + 4-Harmonic Fourier future projection & 36-mo backtest.
   ========================================================================== */
(function (globalScope) {
  "use strict";

  const NOAA_DAILY_URL = "https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_daily_mlo.txt";
  const PREINDUSTRIAL_PPM = 280.0;
  const STORAGE_RAW_KEY = "mlo_co2_cached_raw_v1";
  const STORAGE_META_KEY = "mlo_co2_cached_meta_v1";
  const STORAGE_LANG_KEY = "mlo_co2_lang";
  const MILESTONES = [435, 450, 475, 500];

  const I18N = {
    "zh-Hant": {
      docTitle: "Mauna Loa 大氣 CO₂ 濃度趨勢與推估 | NOAA GML 離線版",
      docDesc: "讀取 NOAA Mauna Loa 每日背景二氧化碳資料 (co2_daily_mlo.txt)，依 mlo.html 7 年滑動季節循環方法計算月均與去季節化趨勢，並於瀏覽器推估未來 CO₂ 濃度。",
      skipLink: "跳至主要內容",
      appTitle: "Mauna Loa 大氣 CO₂ 濃度趨勢與推估",
      loading: "載入中…",
      headerActionsAria: "資料同步與顯示設定",
      syncBtn: "同步 NOAA",
      fileMenu: "檔案 ▾",
      loadLocalTxt: "載入本機 .txt 檔",
      downloadRawTxt: "下載原始 .txt",
      themeToggleAria: "切換深淺色主題",
      switchToDark: "切換至深色模式",
      switchToLight: "切換至淺色模式",
      metricStripAria: "核心觀測與推估摘要",
      kpiDailyLabel: "最新日測",
      kpiMonthlyLabel: "最新完整月均",
      kpiDeseasLabel: "7 年去季節趨勢",
      rangePresetsAria: "時間範圍預設",
      mainChartHeading: "Mauna Loa 大氣 CO₂ 歷史觀測與未來推估時序圖",
      range31d: "近 31 天",
      range1y: "近 1 年",
      range5y: "近 5 年",
      rangeAllHist: "完整歷史",
      range15yForecast: "近 15 年 + 推估",
      rangeAllForecast: "全期 + 推估",
      resetZoom: "重置縮放",
      exportPng: "下載 PNG",
      mainChartAria: "Mauna Loa 大氣二氧化碳濃度歷史觀測與未來推估互動圖表",
      layerTogglesAria: "圖層顯示切換",
      layerDaily: "每日背景",
      layerWeekly: "週平均",
      layerMonthly: "月平均 (紅/藍內插)",
      layerDeseas: "去季節趨勢",
      layerForecast: "未來推估與 95% 區間",
      chartHint: "滾輪縮放・左鍵拖曳平移・雙擊重置",
      tabsSectionAria: "進階分析與資料分頁",
      tabForecast: "未來推估設定與查詢",
      tabDiagnostics: "季節循環與年增率",
      tabTable: "觀測與推估資料表",
      tabMethod: "NOAA 平均與方法說明",
      forecastHeading: "未來濃度推估參數與里程碑",
      forecastDesc: "調整訓練視窗、推估模型或加減速情境時，上方主時序圖會即時同步更新。",
      backtestLoading: "回測計算中…",
      trainWindowLabel: "訓練資料視窗",
      train10y: "近 10 年觀測",
      train15y: "近 15 年觀測（建議基準）",
      train30y: "近 30 年觀測",
      trainAll: "全部完整紀錄（1974–至今）",
      modelModeLabel: "推估情境模型",
      modeQuadratic: "歷史趨勢加速（二次趨勢 + 4 階諧波）",
      modeLinear: "固定目前年增率（線性趨勢 + 4 階諧波）",
      modeCustom: "自訂減碳 / 排放加速度情境",
      horizonLabel: "推估未來年數",
      horizon5y: "+5 年",
      horizon10y: "+10 年",
      horizon25y: "+25 年（至 2051）",
      horizon35y: "+35 年（至 2061）",
      accelSliderLabel: "自訂年增率加速度 (Δg, ppm/yr²)",
      sliderMinLabel: "-0.15（強減碳趨緩）",
      sliderMidLabel: "0.00（維持線性）",
      sliderMaxLabel: "+0.10（排放加速）",
      equationLoading: "模型擬合方程式計算中…",
      lookupHeading: "指定未來年月濃度查詢",
      targetYearLabel: "目標年份",
      targetMonthLabel: "目標月份",
      m1: "1 月",
      m2: "2 月",
      m3: "3 月",
      m4: "4 月",
      m5Peak: "5 月（季節峰值）",
      m6: "6 月",
      m7: "7 月",
      m8: "8 月",
      m9Trough: "9 月（季節谷底）",
      m10: "10 月",
      m11: "11 月",
      m12: "12 月",
      calculating: "計算中…",
      milestonesHeading: "關鍵濃度門檻預計突破時間",
      seasonalHeading: "7 年滑動平均季節循環比較 (Jan–Dec)",
      seasonalDesc: "比較最初 7 年、中期 7 年與最近 7 年的去趨勢月別季節振幅（5 月高峰、9–10 月低谷）。",
      seasonalChartAria: "不同時期7年平均季節循環曲線比較圖",
      growthHeading: "歷年與推估 CO₂ 年增率 (ppm/yr)",
      growthDesc: "依去季節化年均變化顯示年際波動與未來推估年增率走勢。",
      growthChartAria: "歷年與推估二氧化碳年增率柱狀圖",
      tableHeading: "觀測與推估數據明細表",
      tableDesc: "支援關鍵字年份篩選、窄螢幕自動卡片化排版與 CSV 匯出。",
      tableViewsAria: "資料表檢視切換",
      tableViewForecast: "未來推估月別表",
      tableViewMonthly: "NOAA 月平均與趨勢",
      tableViewDaily: "最新 365 筆每日觀測",
      tableFilterLabel: "篩選年份或日期",
      tableFilterPlaceholder: "篩選年份 (如 2030)",
      exportCsv: "匯出 CSV",
      methodCol1Title: "1. NOAA <code>mlo.html</code> 平均準則",
      methodCol1List: `
        <li><strong>每日背景觀測</strong>：直接解析 <code>co2_daily_mlo.txt</code> 經背景大氣篩選之乾空氣莫耳分率 (ppm，WMO X2019 尺度)。</li>
        <li><strong>週平均 (Weekly)</strong>：依照 <code>weekly.html</code>，計算每個週日至週六 (Sunday–Saturday UTC) 有效日測的算術平均。</li>
        <li><strong>月平均中心化修正</strong>：於全期日資料擬合 3 次多項式 + 4 階諧波曲線，將當月觀測日校正至月中時間點 <code>y + (m - 0.5)/12</code>，消除缺測日分布不均的斜率偏差。</li>
        <li><strong>缺測月份內插（藍點）</strong>：如 <code>1975-12</code> 無日測資料，依相鄰月份之去季節殘差線性內插並以藍點標示。</li>
        <li><strong>Maunakea 替代觀測</strong>：2022/11/29–2023/07 因火山噴發改於 Maunakea 觀測，圖中以淡底區塊標示。</li>`,
      methodCol2Title: "2. 7 年滑動去季節化與未來推估",
      methodCol2List: `
        <li><strong>7 年滑動季節循環</strong>：先以 2×12 中心化移動平均分離趨勢，再以目標月份為中心取前後共 <strong>7 年（84 個月）</strong>計算各月平均季節偏差；紀錄最初與最後 3.5 年依 <code>mlo.html</code> 固定取首 7 年與末 7 年視窗。</li>
        <li><strong>純前端未來推估</strong>：於指定訓練視窗上以普通最小平方法 (OLS) 擬合二階/線性趨勢與 4 階諧波，並依歷史多年殘差估計含年際持續性之 <strong>95% 預測區間</strong>。</li>
        <li><strong>36 個月樣本外回測</strong>：保留最後 36 個完整月份作為驗證集，自動輸出實證 <code>RMSE</code>、<code>MAE</code> 與 <code>R²</code>。</li>
        <li><strong>離線與 GitHub Pages 支援</strong>：內建原始純文字快照，雙擊 <code>index.html</code> 即可離線開啟，連網時可透過 CORS 即時同步最新資料。</li>`,
      footerLine: `資料來源：<a href="https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_daily_mlo.txt" target="_blank" rel="noopener noreferrer">NOAA GML Daily CO₂</a> ｜ 平均準則：<a href="https://gml.noaa.gov/ccgg/trends/mlo.html" target="_blank" rel="noopener noreferrer">NOAA Trends in CO₂ (mlo.html)</a> ｜ 純 HTML / CSS / JS 離線應用`,
      monthLabels: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
      sourceLive: "NOAA 線上最新同步",
      sourceCached: "本機快取（已同步 NOAA）",
      sourceSnapshot: "內建離線快照",
      sourceLocalTxt: "本地 co2_daily_mlo.txt",
      sourceImported: "本機匯入：{name}",
      fileCreationPrefix: "NOAA 建檔：",
      coverageMeta: "{count} 日 ({first} ~ {last}) · {months} 個完整月",
      syncingMsg: "正在連線 NOAA 擷取最新資料…",
      syncFailedMsg: "目前無法連線 NOAA（{err}），維持本機離線資料。",
      loadFailedMsg: "載入檔案失敗：{err}",
      kpiDailySub: "{date} (UTC) ｜ 較 1 年前 {delta} ppm",
      kpiMonthlySub: "{key} ({days} 日) ｜ YoY {delta}{partial}",
      kpiPartialNote: " ｜ {key} 累計 {days} 日均 {avg}",
      kpiDeseasSub: "年增 +{growth}/yr ｜ 較 280 ppm +{pct}%",
      kpiForecastLabel: "+{years} 年後推估 ({key})",
      kpiForecastSub: "含季節 {avg} (95%: {low}~{high})",
      modeNameQuad: "歷史趨勢加速模型",
      modeNameLin: "固定目前年增率模型",
      modeNameCustom: "自訂加減速情境",
      equationHtml: "<strong>{mode}</strong>（訓練區間 <code>{start}</code> ~ <code>{end}</code>）：目前基準 <code>{b0} ppm</code>，起始年增率 <code>{b1} ppm/yr</code>，加速度 <code>{acc} ppm/yr²</code>，擬合殘差 RMSE <code>{rmse} ppm</code>。",
      backtestOk: "近 36 個月樣本外回測：RMSE {rmse} ppm ｜ MAE {mae} ppm ｜ R² {r2}",
      backtestInsufficient: "資料量不足以進行 36 個月回測",
      notReached60: "60 年內未達",
      ymFormat: "{y} 年 {m} 月",
      milestoneSeasonal: "季節高點首破：<strong>{hit}</strong>",
      milestoneDeseas: "去季節趨勢突破：{hit}",
      yearOption: "{y} 年",
      lookupResultHtml: "<div><strong>{y} 年 {m} 月推估結果</strong></div><div>預測月平均（含季節波動）：<strong>{avg} ppm</strong></div><div>去季節長期趨勢：<strong>{deseas} ppm</strong>（較目前 {delta} ppm）</div><div>95% 預測區間：<code>{low} ~ {high} ppm</code></div><div>較工業革命前 (280 ppm)：+{over280} ppm（+{pct}%）</div>",
      tableCapForecast: "未來推估月別 CO₂ 濃度明細（共 {n} 筆）",
      tableHeadersForecast: ["年月", "推估月平均 (ppm)", "去季節趨勢 (ppm)", "95% 下界", "95% 上界", "推估年增率"],
      tableCapMonthly: "NOAA 中心化月平均與 7 年滑動去季節趨勢（共 {n} 筆）",
      tableHeadersMonthly: ["年月", "中心化月均 (ppm)", "去季節趨勢 (ppm)", "觀測日數", "原始算術平均", "狀態"],
      tableMissingDays: "0 (缺測)",
      tableStatusInterp: "藍點內插",
      tableStatusObs: "已觀測",
      tableCapDaily: "最新每日背景 CO₂ 觀測紀錄（顯示 {n} 筆）",
      tableHeadersDaily: ["日期 (UTC)", "日平均 CO₂ (ppm)", "十進位年份", "年", "月", "日"],
      eruptionFull: "火山停測 / Maunakea 替代",
      eruptionShort: "Maunakea",
      tipForecast: "<strong>{y} 年 {m} 月（未來推估）</strong><div>推估月均：<b>{avg} ppm</b></div><div>推估去季節趨勢：<b>{deseas} ppm</b></div><div>95% 預測區間：{low} ~ {high}</div><div>預估年增率：{rate} ppm/yr</div>",
      tipDaily: "<strong>{date}（每日觀測）</strong><div>每日背景濃度：<b>{val} ppm</b></div>",
      tipDailyMonthlyNote: "<div>當月平均：{avg} ppm ｜ 趨勢：{deseas}</div>",
      tipMonthly: "<strong>{y} 年 {m} 月{interp}</strong><div>中心化月均：<b>{avg} ppm</b></div><div>去季節化趨勢：<b>{deseas} ppm</b></div><div>觀測天數：{days} 天 {unc}</div>",
      tipInterpTag: "（缺測內插・藍點）",
      seasEarlyFull: "{s}–{e} (最初 7 年)",
      seasMidFull: "{s}–{e} (中期 7 年)",
      seasRecentFull: "{s}–{e} (最近 7 年)",
      seasCompact: "{s}–{e}",
      tipSeasonal: "<strong>{month} 季節循環偏差</strong><div>{l1}：{v1} ppm</div><div>{l2}：{v2} ppm</div><div>{l3}：<b>{v3} ppm</b></div>",
      growthLegendObs: "歷史去季節年增率",
      growthLegendFc: "推估年增率",
      growthLegendObsShort: "歷史",
      growthLegendFcShort: "推估",
      tipGrowth: "<strong>{y} 年{tag}</strong><div>去季節年增率：<b>{val} ppm/yr</b></div>",
      tipGrowthObs: "（觀測）",
      tipGrowthFc: "（推估）"
    },
    en: {
      docTitle: "Mauna Loa CO₂ Trends & Forecast | NOAA GML Offline App",
      docDesc: "Reads NOAA Mauna Loa daily background CO₂ (co2_daily_mlo.txt), computes center-of-month and 7-year deseasonalized trends per mlo.html, and forecasts future concentrations offline in pure HTML/CSS/JS.",
      skipLink: "Skip to main content",
      appTitle: "Mauna Loa Atmospheric CO₂ Trends & Forecast",
      loading: "Loading…",
      headerActionsAria: "Data sync and display settings",
      syncBtn: "Sync NOAA",
      fileMenu: "File ▾",
      loadLocalTxt: "Load Local .txt",
      downloadRawTxt: "Download Raw .txt",
      themeToggleAria: "Toggle light or dark theme",
      switchToDark: "Switch to dark theme",
      switchToLight: "Switch to light theme",
      metricStripAria: "Key observation and forecast summary",
      kpiDailyLabel: "Latest Daily",
      kpiMonthlyLabel: "Latest Full Month",
      kpiDeseasLabel: "7-Yr Deseasonalized",
      rangePresetsAria: "Time range presets",
      mainChartHeading: "Mauna Loa Atmospheric CO₂ Historical Record and Forecast",
      range31d: "31 Days",
      range1y: "1 Year",
      range5y: "5 Years",
      rangeAllHist: "Full History",
      range15yForecast: "15Y + Forecast",
      rangeAllForecast: "All + Forecast",
      resetZoom: "Reset Zoom",
      exportPng: "Save PNG",
      mainChartAria: "Interactive time-series chart of Mauna Loa atmospheric CO₂ observations and forecast",
      layerTogglesAria: "Chart layer toggles",
      layerDaily: "Daily",
      layerWeekly: "Weekly",
      layerMonthly: "Monthly (Red / Blue interp.)",
      layerDeseas: "Deseasonalized",
      layerForecast: "Forecast & 95% PI",
      chartHint: "Scroll to zoom · Drag to pan · Double-click to reset",
      tabsSectionAria: "Analysis and data tabs",
      tabForecast: "Forecast & Lookup",
      tabDiagnostics: "Seasonal Cycle & Growth",
      tabTable: "Data Explorer Table",
      tabMethod: "NOAA Methodology",
      forecastHeading: "Future CO₂ Forecast Parameters & Milestones",
      forecastDesc: "Adjusting the training window, scenario model, or acceleration immediately updates the main chart above.",
      backtestLoading: "Running backtest…",
      trainWindowLabel: "Training Window",
      train10y: "Last 10 Years",
      train15y: "Last 15 Years (Recommended)",
      train30y: "Last 30 Years",
      trainAll: "Full Record (1974–Present)",
      modelModeLabel: "Forecast Scenario",
      modeQuadratic: "Historical Acceleration (Quadratic + 4 Harmonics)",
      modeLinear: "Constant Current Growth (Linear + 4 Harmonics)",
      modeCustom: "Custom Mitigation / Emissions Acceleration",
      horizonLabel: "Forecast Horizon",
      horizon5y: "+5 Years",
      horizon10y: "+10 Years",
      horizon25y: "+25 Years (to 2051)",
      horizon35y: "+35 Years (to 2061)",
      accelSliderLabel: "Custom Growth Acceleration (Δg, ppm/yr²)",
      sliderMinLabel: "-0.15 (Strong Mitigation)",
      sliderMidLabel: "0.00 (Linear)",
      sliderMaxLabel: "+0.10 (Accelerating)",
      equationLoading: "Fitting regression equation…",
      lookupHeading: "Target Year & Month Lookup",
      targetYearLabel: "Target Year",
      targetMonthLabel: "Target Month",
      m1: "Jan",
      m2: "Feb",
      m3: "Mar",
      m4: "Apr",
      m5Peak: "May (Seasonal Peak)",
      m6: "Jun",
      m7: "Jul",
      m8: "Aug",
      m9Trough: "Sep (Seasonal Trough)",
      m10: "Oct",
      m11: "Nov",
      m12: "Dec",
      calculating: "Calculating…",
      milestonesHeading: "Projected CO₂ Threshold Crossings",
      seasonalHeading: "7-Year Moving Seasonal Cycle Comparison (Jan–Dec)",
      seasonalDesc: "Compares early, mid-record, and recent 7-year detrended monthly cycles (May peak, Sep–Oct trough).",
      seasonalChartAria: "Comparison chart of 7-year average seasonal cycles",
      growthHeading: "Historical & Projected Annual CO₂ Growth Rate (ppm/yr)",
      growthDesc: "Annual change in deseasonalized CO₂ showing interannual variability and projected growth.",
      growthChartAria: "Bar chart of historical and projected annual CO₂ growth rates",
      tableHeading: "Observations & Forecast Data Table",
      tableDesc: "Supports year/date search filtering, mobile card stacking, and CSV export.",
      tableViewsAria: "Table view switcher",
      tableViewForecast: "Monthly Forecast",
      tableViewMonthly: "NOAA Monthly & Trend",
      tableViewDaily: "Latest 365 Daily",
      tableFilterLabel: "Filter by year or date",
      tableFilterPlaceholder: "Filter (e.g. 2030)",
      exportCsv: "Export CSV",
      methodCol1Title: "1. NOAA <code>mlo.html</code> Averaging Rules",
      methodCol1List: `
        <li><strong>Daily Background</strong>: Parses <code>co2_daily_mlo.txt</code> dry-air mole fraction (ppm, WMO X2019 scale) screened for steady background air.</li>
        <li><strong>Weekly Mean</strong>: Per <code>weekly.html</code>, arithmetic mean of valid daily means in each Sunday–Saturday UTC calendar week.</li>
        <li><strong>Center-of-Month Correction</strong>: Fits a global cubic + 4-harmonic reference curve and shifts each day to mid-month <code>y + (m - 0.5)/12</code> to eliminate asymmetric missing-day bias.</li>
        <li><strong>Interpolated Missing Months (Blue)</strong>: Months with zero observations (e.g. <code>1975-12</code>) are interpolated from adjacent anomalies and plotted in blue.</li>
        <li><strong>Maunakea Backup Site</strong>: Shaded band marks Nov 29, 2022 – Jul 4, 2023 eruption hiatus when observations moved to Maunakea.</li>`,
      methodCol2Title: "2. 7-Year Deseasonalization & Forecast Model",
      methodCol2List: `
        <li><strong>7-Year Moving Seasonal Cycle</strong>: Removes a 2×12 centered moving-average trend and averages monthly deviations over a <strong>7-year (84-month)</strong> window, clamping the first and last 3.5 years to the first and last 7 years per <code>mlo.html</code>.</li>
        <li><strong>Client-Side OLS Forecast</strong>: Fits polynomial trend + 4 annual harmonics on the selected training window with persistence-adjusted <strong>95% prediction intervals</strong>.</li>
        <li><strong>36-Month Out-of-Sample Backtest</strong>: Holds out the latest 36 completed months and reports empirical <code>RMSE</code>, <code>MAE</code>, and <code>R²</code>.</li>
        <li><strong>Offline & GitHub Pages Ready</strong>: Bundles raw text snapshot for <code>file://</code> offline use plus live NOAA CORS sync when online.</li>`,
      footerLine: `Data: <a href="https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_daily_mlo.txt" target="_blank" rel="noopener noreferrer">NOAA GML Daily CO₂</a> · Methodology: <a href="https://gml.noaa.gov/ccgg/trends/mlo.html" target="_blank" rel="noopener noreferrer">NOAA Trends in CO₂ (mlo.html)</a> · Pure HTML / CSS / JS`,
      monthLabels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      sourceLive: "NOAA Live Synced",
      sourceCached: "Local Cache (NOAA)",
      sourceSnapshot: "Offline Snapshot",
      sourceLocalTxt: "Local co2_daily_mlo.txt",
      sourceImported: "Imported: {name}",
      fileCreationPrefix: "NOAA Created: ",
      coverageMeta: "{count} days ({first} – {last}) · {months} full months",
      syncingMsg: "Fetching latest co2_daily_mlo.txt from NOAA…",
      syncFailedMsg: "Cannot reach NOAA ({err}); keeping offline data.",
      loadFailedMsg: "Failed to load file: {err}",
      kpiDailySub: "{date} (UTC) · {delta} ppm YoY",
      kpiMonthlySub: "{key} ({days}d) · YoY {delta}{partial}",
      kpiPartialNote: " · {key} ({days}d) avg {avg}",
      kpiDeseasSub: "+{growth}/yr YoY · +{pct}% vs 280 ppm",
      kpiForecastLabel: "+{years}Y Forecast ({key})",
      kpiForecastSub: "Seasonal {avg} (95%: {low}–{high})",
      modeNameQuad: "Historical Acceleration",
      modeNameLin: "Constant Current Growth",
      modeNameCustom: "Custom Acceleration",
      equationHtml: "<strong>{mode}</strong> (Window <code>{start}</code> – <code>{end}</code>): Baseline <code>{b0} ppm</code>, initial rate <code>{b1} ppm/yr</code>, accel <code>{acc} ppm/yr²</code>, fit RMSE <code>{rmse} ppm</code>.",
      backtestOk: "36-Mo Backtest: RMSE {rmse} ppm · MAE {mae} ppm · R² {r2}",
      backtestInsufficient: "Insufficient history for 36-month backtest",
      notReached60: "Not reached in 60 yrs",
      ymFormat: "{mName} {y}",
      milestoneSeasonal: "Seasonal Peak: <strong>{hit}</strong>",
      milestoneDeseas: "Deseasonalized Trend: {hit}",
      yearOption: "{y}",
      lookupResultHtml: "<div><strong>Projection for {mName} {y}</strong></div><div>Monthly Mean (Seasonal): <strong>{avg} ppm</strong></div><div>Deseasonalized Trend: <strong>{deseas} ppm</strong> ({delta} vs now)</div><div>95% Prediction Interval: <code>{low} – {high} ppm</code></div><div>vs Pre-Industrial (280 ppm): +{over280} ppm (+{pct}%)</div>",
      tableCapForecast: "Projected Monthly CO₂ Concentrations ({n} rows)",
      tableHeadersForecast: ["Month", "Forecast Mean (ppm)", "Deseasonalized (ppm)", "95% Low", "95% High", "Growth Rate"],
      tableCapMonthly: "NOAA Centered Monthly Mean & 7-Year Deseasonalized Trend ({n} rows)",
      tableHeadersMonthly: ["Month", "Centered Mean (ppm)", "Deseasonalized (ppm)", "Obs Days", "Raw Mean", "Status"],
      tableMissingDays: "0 (Missing)",
      tableStatusInterp: "Interpolated (Blue)",
      tableStatusObs: "Observed",
      tableCapDaily: "Latest Daily Background CO₂ Observations ({n} rows)",
      tableHeadersDaily: ["Date (UTC)", "Daily CO₂ (ppm)", "Decimal Year", "Year", "Month", "Day"],
      eruptionFull: "Eruption / Maunakea Backup",
      eruptionShort: "Maunakea",
      tipForecast: "<strong>{mName} {y} (Forecast)</strong><div>Monthly Mean: <b>{avg} ppm</b></div><div>Deseasonalized: <b>{deseas} ppm</b></div><div>95% PI: {low} – {high}</div><div>Growth Rate: {rate} ppm/yr</div>",
      tipDaily: "<strong>{date} (Daily)</strong><div>Daily CO₂: <b>{val} ppm</b></div>",
      tipDailyMonthlyNote: "<div>Month Avg: {avg} ppm · Trend: {deseas}</div>",
      tipMonthly: "<strong>{mName} {y}{interp}</strong><div>Centered Mean: <b>{avg} ppm</b></div><div>Deseasonalized: <b>{deseas} ppm</b></div><div>Obs Days: {days} {unc}</div>",
      tipInterpTag: " (Interpolated)",
      seasEarlyFull: "{s}–{e} (First 7 Yr)",
      seasMidFull: "{s}–{e} (Mid 7 Yr)",
      seasRecentFull: "{s}–{e} (Recent 7 Yr)",
      seasCompact: "{s}–{e}",
      tipSeasonal: "<strong>{month} Seasonal Anomaly</strong><div>{l1}: {v1} ppm</div><div>{l2}: {v2} ppm</div><div>{l3}: <b>{v3} ppm</b></div>",
      growthLegendObs: "Observed Growth",
      growthLegendFc: "Projected Growth",
      growthLegendObsShort: "Observed",
      growthLegendFcShort: "Forecast",
      tipGrowth: "<strong>{y}{tag}</strong><div>Annual Growth: <b>{val} ppm/yr</b></div>",
      tipGrowthObs: " (Observed)",
      tipGrowthFc: " (Forecast)"
    }
  };

  /* ------------------------------------------------------------------------
     1. Parsing & Calendar Utilities
     ------------------------------------------------------------------------ */
  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function parseNoaaDailyTxt(rawText) {
    if (typeof rawText !== "string" || !rawText.trim()) {
      throw new Error("空白或無效的文字資料內容");
    }
    const lines = rawText.split(/\r?\n/);
    let fileCreation = "";
    const daily = [];

    for (let i = 0; i < lines.length; i++) {
      const t = lines[i].trim();
      if (!t) continue;
      if (t.startsWith("#")) {
        const fcMatch = t.match(/File Creation:\s*(.+)$/i);
        if (fcMatch) fileCreation = fcMatch[1].trim();
        continue;
      }
      const parts = t.split(/\s+/);
      if (parts.length < 5) continue;
      const y = Number(parts[0]);
      const m = Number(parts[1]);
      const d = Number(parts[2]);
      const dec = Number(parts[3]);
      const val = Number(parts[4]);
      if (
        !Number.isFinite(y) ||
        !Number.isFinite(m) ||
        !Number.isFinite(d) ||
        !Number.isFinite(dec) ||
        !Number.isFinite(val) ||
        val <= 0 ||
        m < 1 ||
        m > 12 ||
        d < 1 ||
        d > 31
      ) {
        continue;
      }
      daily.push({
        y,
        m,
        d,
        dec,
        val,
        dateStr: `${y}-${pad2(m)}-${pad2(d)}`,
        utcMs: Date.UTC(y, m - 1, d)
      });
    }

    if (daily.length < 100) {
      throw new Error(`解析到的有效每日觀測筆數過少 (${daily.length} 筆)`);
    }

    daily.sort((a, b) => a.utcMs - b.utcMs);
    return {
      daily,
      meta: {
        fileCreation,
        recordCount: daily.length,
        firstDate: daily[0].dateStr,
        lastDate: daily[daily.length - 1].dateStr
      }
    };
  }

  function dateToDecimal(y, m, d) {
    const start = Date.UTC(y, 0, 1);
    const next = Date.UTC(y + 1, 0, 1);
    const cur = Date.UTC(y, m - 1, d);
    return y + (cur - start) / (next - start);
  }

  /* ------------------------------------------------------------------------
     2. Linear Algebra / OLS Solver
     ------------------------------------------------------------------------ */
  function solveLinearSystem(matrix, rhs) {
    const n = matrix.length;
    const A = matrix.map((row, i) => {
      const copy = new Float64Array(n + 1);
      for (let j = 0; j < n; j++) copy[j] = row[j];
      copy[n] = rhs[i];
      return copy;
    });

    for (let i = 0; i < n; i++) {
      let maxRow = i;
      let maxVal = Math.abs(A[i][i]);
      for (let k = i + 1; k < n; k++) {
        const v = Math.abs(A[k][i]);
        if (v > maxVal) {
          maxVal = v;
          maxRow = k;
        }
      }
      if (maxRow !== i) {
        const tmp = A[i];
        A[i] = A[maxRow];
        A[maxRow] = tmp;
      }
      if (Math.abs(A[i][i]) < 1e-12) {
        A[i][i] = A[i][i] >= 0 ? 1e-10 : -1e-10;
      }
      const pivot = A[i][i];
      for (let k = i + 1; k < n; k++) {
        const factor = A[k][i] / pivot;
        if (factor === 0) continue;
        for (let j = i; j <= n; j++) {
          A[k][j] -= factor * A[i][j];
        }
      }
    }

    const x = new Float64Array(n);
    for (let i = n - 1; i >= 0; i--) {
      let sum = A[i][n];
      for (let j = i + 1; j < n; j++) {
        sum -= A[i][j] * x[j];
      }
      x[i] = sum / A[i][i];
    }
    return x;
  }

  function invertSymmetricMatrix(matrix) {
    const n = matrix.length;
    const aug = matrix.map((row, i) => {
      const r = new Float64Array(2 * n);
      for (let j = 0; j < n; j++) r[j] = row[j];
      r[n + i] = 1;
      return r;
    });

    for (let i = 0; i < n; i++) {
      let maxRow = i;
      for (let k = i + 1; k < n; k++) {
        if (Math.abs(aug[k][i]) > Math.abs(aug[maxRow][i])) maxRow = k;
      }
      if (maxRow !== i) {
        const tmp = aug[i];
        aug[i] = aug[maxRow];
        aug[maxRow] = tmp;
      }
      if (Math.abs(aug[i][i]) < 1e-12) {
        aug[i][i] = aug[i][i] >= 0 ? 1e-10 : -1e-10;
      }
      const pivot = aug[i][i];
      for (let j = 0; j < 2 * n; j++) aug[i][j] /= pivot;
      for (let k = 0; k < n; k++) {
        if (k === i) continue;
        const f = aug[k][i];
        if (f === 0) continue;
        for (let j = 0; j < 2 * n; j++) {
          aug[k][j] -= f * aug[i][j];
        }
      }
    }

    return aug.map((row) => Array.from(row.slice(n)));
  }

  function fitPolyHarmonic(points, opts = {}) {
    const degree = opts.degree ?? 2;
    const harmonics = opts.harmonics ?? 4;
    const tCenter = opts.tCenter ?? 2000;
    const tScale = opts.tScale ?? 25;
    const p = degree + 1 + harmonics * 2;

    const basis = (t) => {
      const u = (t - tCenter) / tScale;
      const b = new Float64Array(p);
      let pow = 1;
      for (let d = 0; d <= degree; d++) {
        b[d] = pow;
        pow *= u;
      }
      let idx = degree + 1;
      for (let h = 1; h <= harmonics; h++) {
        const ang = 2 * Math.PI * h * t;
        b[idx++] = Math.cos(ang);
        b[idx++] = Math.sin(ang);
      }
      return b;
    };

    const XTX = Array.from({ length: p }, () => new Float64Array(p));
    const XTy = new Float64Array(p);

    for (let k = 0; k < points.length; k++) {
      const pt = points[k];
      const b = basis(pt.dec);
      const yVal = pt.val;
      for (let i = 0; i < p; i++) {
        XTy[i] += b[i] * yVal;
        for (let j = i; j < p; j++) {
          XTX[i][j] += b[i] * b[j];
        }
      }
    }
    for (let i = 0; i < p; i++) {
      for (let j = 0; j < i; j++) {
        XTX[i][j] = XTX[j][i];
      }
    }

    const coef = solveLinearSystem(XTX, XTy);
    const invXTX = invertSymmetricMatrix(XTX);

    let sse = 0;
    for (let k = 0; k < points.length; k++) {
      const b = basis(points[k].dec);
      let pred = 0;
      for (let i = 0; i < p; i++) pred += b[i] * coef[i];
      const err = points[k].val - pred;
      sse += err * err;
    }
    const dof = Math.max(1, points.length - p);
    const rmse = Math.sqrt(sse / dof);

    const evalTotal = (t) => {
      const b = basis(t);
      let s = 0;
      for (let i = 0; i < p; i++) s += b[i] * coef[i];
      return s;
    };
    const evalTrend = (t) => {
      const u = (t - tCenter) / tScale;
      let s = 0;
      let pow = 1;
      for (let d = 0; d <= degree; d++) {
        s += coef[d] * pow;
        pow *= u;
      }
      return s;
    };
    const evalSeasonal = (t) => evalTotal(t) - evalTrend(t);
    const leverage = (t) => {
      const b = basis(t);
      let q = 0;
      for (let i = 0; i < p; i++) {
        let rowSum = 0;
        for (let j = 0; j < p; j++) rowSum += invXTX[i][j] * b[j];
        q += b[i] * rowSum;
      }
      return Math.max(0, q);
    };

    return {
      degree,
      harmonics,
      tCenter,
      tScale,
      coef,
      invXTX,
      rmse,
      basis,
      evalTotal,
      evalTrend,
      evalSeasonal,
      leverage
    };
  }

  /* ------------------------------------------------------------------------
     3. NOAA Weekly, Monthly (Centered) & 7-Year Deseasonalization Engine
     ------------------------------------------------------------------------ */
  function computeWeeklySeries(daily) {
    const byWeek = new Map();
    for (let i = 0; i < daily.length; i++) {
      const r = daily[i];
      const dow = new Date(r.utcMs).getUTCDay(); // 0=Sun..6=Sat
      const weekStartMs = r.utcMs - dow * 86400000;
      let arr = byWeek.get(weekStartMs);
      if (!arr) {
        arr = [];
        byWeek.set(weekStartMs, arr);
      }
      arr.push(r);
    }

    const weeks = [];
    const sortedKeys = Array.from(byWeek.keys()).sort((a, b) => a - b);
    for (const startMs of sortedKeys) {
      const arr = byWeek.get(startMs);
      let sum = 0;
      let decSum = 0;
      for (const r of arr) {
        sum += r.val;
        decSum += r.dec;
      }
      const avg = sum / arr.length;
      let varSum = 0;
      for (const r of arr) {
        const d = r.val - avg;
        varSum += d * d;
      }
      const dt = new Date(startMs);
      const weekStartStr = `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
      const midDt = new Date(startMs + 3 * 86400000);
      const decCenter = dateToDecimal(
        midDt.getUTCFullYear(),
        midDt.getUTCMonth() + 1,
        midDt.getUTCDate()
      );
      weeks.push({
        weekStartMs: startMs,
        weekStartStr,
        dec: decCenter,
        decMeanObs: decSum / arr.length,
        avg,
        ndays: arr.length,
        std: arr.length > 1 ? Math.sqrt(varSum / (arr.length - 1)) : 0
      });
    }
    return weeks;
  }

  function computeNoaaMonthlyAndSeasonal(daily) {
    const refModel = fitPolyHarmonic(daily, {
      degree: 3,
      harmonics: 4,
      tCenter: 2000,
      tScale: 25
    });

    const lastObs = daily[daily.length - 1];
    const isLastMonthComplete = lastObs.d >= 28;
    let endY = lastObs.y;
    let endM = lastObs.m;
    if (!isLastMonthComplete) {
      endM -= 1;
      if (endM === 0) {
        endM = 12;
        endY -= 1;
      }
    }

    const byYM = new Map();
    for (let i = 0; i < daily.length; i++) {
      const r = daily[i];
      const key = `${r.y}-${pad2(r.m)}`;
      let arr = byYM.get(key);
      if (!arr) {
        arr = [];
        byYM.set(key, arr);
      }
      arr.push(r);
    }

    const firstY = daily[0].y;
    const firstM = daily[0].m;
    const months = [];

    for (let y = firstY; y <= endY; y++) {
      const mStart = y === firstY ? firstM : 1;
      const mEnd = y === endY ? endM : 12;
      for (let m = mStart; m <= mEnd; m++) {
        const key = `${y}-${pad2(m)}`;
        const arr = byYM.get(key);
        const decMid = y + (m - 0.5) / 12;
        if (arr && arr.length > 0) {
          const fMid = refModel.evalTotal(decMid);
          let corrSum = 0;
          let rawSum = 0;
          const residuals = [];
          for (const r of arr) {
            const fDay = refModel.evalTotal(r.dec);
            corrSum += r.val - (fDay - fMid);
            rawSum += r.val;
            residuals.push(r.val - fDay);
          }
          const avg = corrSum / arr.length;
          const rawAvg = rawSum / arr.length;
          const meanRes = residuals.reduce((s, v) => s + v, 0) / arr.length;
          let varRes = 0;
          for (const rv of residuals) {
            const d = rv - meanRes;
            varRes += d * d;
          }
          const stdDev = arr.length > 1 ? Math.sqrt(varRes / (arr.length - 1)) : 0.45;
          // NOAA notes daily errors are autocorrelated; ~2 * s / sqrt(k) approximates monthly mean unc
          const unc = arr.length >= 2 ? (2.0 * stdDev) / Math.sqrt(arr.length) : 0.65;
          months.push({
            y,
            m,
            key,
            dec: decMid,
            avg,
            rawAvg,
            ndays: arr.length,
            stdDev,
            unc,
            interpolated: false,
            deseas: null,
            seasonalAnomaly: null
          });
        } else {
          months.push({
            y,
            m,
            key,
            dec: decMid,
            avg: null,
            rawAvg: null,
            ndays: 0,
            stdDev: null,
            unc: null,
            interpolated: true,
            deseas: null,
            seasonalAnomaly: null
          });
        }
      }
    }

    // Interpolate missing months (e.g., 1975-12) using smooth seasonal ref + linear deseasonalized anomaly
    for (let i = 0; i < months.length; i++) {
      if (months[i].avg !== null) continue;
      let prev = i - 1;
      while (prev >= 0 && months[prev].avg === null) prev--;
      let next = i + 1;
      while (next < months.length && months[next].avg === null) next++;
      if (prev >= 0 && next < months.length) {
        const rPrev = months[prev].avg - refModel.evalTotal(months[prev].dec);
        const rNext = months[next].avg - refModel.evalTotal(months[next].dec);
        const w = (months[i].dec - months[prev].dec) / (months[next].dec - months[prev].dec);
        months[i].avg = refModel.evalTotal(months[i].dec) + rPrev * (1 - w) + rNext * w;
      } else if (prev >= 0) {
        months[i].avg = refModel.evalTotal(months[i].dec) + (months[prev].avg - refModel.evalTotal(months[prev].dec));
      } else if (next < months.length) {
        months[i].avg = refModel.evalTotal(months[i].dec) + (months[next].avg - refModel.evalTotal(months[next].dec));
      }
    }

    // 2x12 centered moving average trend with boundary extension via refModel
    const N = months.length;
    const getExtendedAvg = (idx) => {
      if (idx >= 0 && idx < N) return months[idx].avg;
      const edge = idx < 0 ? months[0] : months[N - 1];
      const deltaMonths = idx < 0 ? idx : idx - (N - 1);
      const dec = edge.dec + deltaMonths / 12;
      const edgeAnomaly = edge.avg - refModel.evalTotal(edge.dec);
      return refModel.evalTotal(dec) + edgeAnomaly;
    };

    const detrended = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      let ma = 0.5 * getExtendedAvg(i - 6) + 0.5 * getExtendedAvg(i + 6);
      for (let k = -5; k <= 5; k++) {
        ma += getExtendedAvg(i + k);
      }
      ma /= 12;
      detrended[i] = months[i].avg - ma;
    }

    const computeWindowCycle = (startIdx, endIdx) => {
      const sums = new Float64Array(12);
      const cnts = new Int32Array(12);
      for (let j = startIdx; j <= endIdx; j++) {
        const mi = months[j].m - 1;
        sums[mi] += detrended[j];
        cnts[mi]++;
      }
      const cyc = new Float64Array(12);
      let meanCyc = 0;
      for (let m = 0; m < 12; m++) {
        cyc[m] = cnts[m] > 0 ? sums[m] / cnts[m] : 0;
        meanCyc += cyc[m] / 12;
      }
      for (let m = 0; m < 12; m++) {
        cyc[m] -= meanCyc;
      }
      return Array.from(cyc);
    };

    // NOAA mlo.html: moving average of SEVEN adjacent seasonal cycles (84 months),
    // clamped to first 7 years / last 7 years at the ends (first/last 3.5 years).
    for (let i = 0; i < N; i++) {
      let start = i - 42;
      let end = i + 41;
      if (start < 0) {
        start = 0;
        end = Math.min(N - 1, 83);
      }
      if (end >= N) {
        end = N - 1;
        start = Math.max(0, N - 84);
      }
      const cyc = computeWindowCycle(start, end);
      const seas = cyc[months[i].m - 1];
      months[i].seasonalAnomaly = seas;
      months[i].deseas = months[i].avg - seas;
    }

    // 3 diagnostic 7-year seasonal cycles for Chart 2
    const earlyEnd = Math.min(N - 1, 83);
    const midCenter = Math.floor(N / 2);
    const midStart = Math.max(0, midCenter - 42);
    const midEnd = Math.min(N - 1, midStart + 83);
    const recentStart = Math.max(0, N - 84);

    const seasonalProfiles = {
      early: {
        kind: "early",
        startY: months[0].y,
        endY: months[earlyEnd].y,
        label: `${months[0].y}–${months[earlyEnd].y} (最初 7 年)`,
        values: computeWindowCycle(0, earlyEnd)
      },
      mid: {
        kind: "mid",
        startY: months[midStart].y,
        endY: months[midEnd].y,
        label: `${months[midStart].y}–${months[midEnd].y} (中期 7 年)`,
        values: computeWindowCycle(midStart, midEnd)
      },
      recent: {
        kind: "recent",
        startY: months[recentStart].y,
        endY: months[N - 1].y,
        label: `${months[recentStart].y}–${months[N - 1].y} (最近 7 年)`,
        values: computeWindowCycle(recentStart, N - 1)
      }
    };

    // Preliminary partial current month summary if last month is incomplete
    let partialCurrentMonth = null;
    if (!isLastMonthComplete) {
      const pKey = `${lastObs.y}-${pad2(lastObs.m)}`;
      const pArr = byYM.get(pKey) || [];
      if (pArr.length > 0) {
        const pAvg = pArr.reduce((s, r) => s + r.val, 0) / pArr.length;
        partialCurrentMonth = {
          y: lastObs.y,
          m: lastObs.m,
          key: pKey,
          ndays: pArr.length,
          rawAvg: pAvg,
          lastDay: lastObs.d
        };
      }
    }

    // Annual growth rates from complete calendar years (mean deseasonalized diff)
    const yearMap = new Map();
    for (const mo of months) {
      if (!yearMap.has(mo.y)) yearMap.set(mo.y, []);
      yearMap.get(mo.y).push(mo.deseas);
    }
    const fullYears = [];
    for (const [yr, vals] of yearMap.entries()) {
      if (vals.length === 12) {
        fullYears.push({
          y: yr,
          meanDeseas: vals.reduce((s, v) => s + v, 0) / 12
        });
      }
    }
    fullYears.sort((a, b) => a.y - b.y);
    const annualGrowth = [];
    for (let i = 1; i < fullYears.length; i++) {
      if (fullYears[i].y === fullYears[i - 1].y + 1) {
        annualGrowth.push({
          y: fullYears[i].y,
          growth: fullYears[i].meanDeseas - fullYears[i - 1].meanDeseas
        });
      }
    }

    return {
      refModel,
      months,
      partialCurrentMonth,
      seasonalProfiles,
      annualGrowth
    };
  }

  /* ------------------------------------------------------------------------
     4. Future CO₂ Forecasting, 95% Prediction Interval & 36-Month Backtest
     ------------------------------------------------------------------------ */
  function calibratePersistenceGamma(completedMonths, trainYears) {
    // Estimate multi-year variance growth rate due to ENSO/interannual autocorrelation
    if (completedMonths.length < 180) return 0.35;
    const trainCount = trainYears === "all" ? 180 : Math.min(180, Number(trainYears) * 12);
    const testHorizons = [12, 24, 36, 48, 60];
    const sqErrs = [];
    const taus = [];
    const step = 24;
    for (let end = Math.max(trainCount, completedMonths.length - 180); end <= completedMonths.length - 60; end += step) {
      const sub = completedMonths.slice(end - trainCount, end);
      const tLast = sub[sub.length - 1].dec;
      const pts = sub.map((m) => ({ dec: m.dec, val: m.avg }));
      const fit = fitPolyHarmonic(pts, { degree: 1, harmonics: 4, tCenter: tLast, tScale: 1 });
      for (const h of testHorizons) {
        const target = completedMonths[end + h - 1];
        if (!target) continue;
        const err = target.avg - fit.evalTotal(target.dec);
        sqErrs.push((err * err) / Math.max(0.05, fit.rmse * fit.rmse) - 1);
        taus.push(h / 12);
      }
    }
    if (taus.length < 5) return 0.35;
    let num = 0;
    let den = 0;
    for (let i = 0; i < taus.length; i++) {
      num += taus[i] * sqErrs[i];
      den += taus[i] * taus[i];
    }
    const rawGamma = den > 0 ? num / den : 0.35;
    return Math.max(0.15, Math.min(1.5, rawGamma));
  }

  function createScenarioPredictor(trainMonths, mode, customAccel, persistenceGamma) {
    const last = trainMonths[trainMonths.length - 1];
    const tLast = last.dec;
    const pts = trainMonths.map((m) => ({ dec: m.dec, val: m.avg }));

    const fitQuad = fitPolyHarmonic(pts, { degree: 2, harmonics: 4, tCenter: tLast, tScale: 1 });
    const fitLin = fitPolyHarmonic(pts, { degree: 1, harmonics: 4, tCenter: tLast, tScale: 1 });

    // Reference growth rate at tLast
    const baseFit = mode === "linear" ? fitLin : fitQuad;
    const beta0 = mode === "custom" ? fitLin.coef[0] : baseFit.coef[0];
    // For custom mode, start from current instantaneous slope (fitQuad.coef[1] if >=10y else fitLin.coef[1])
    const beta1 =
      mode === "custom"
        ? (trainMonths.length >= 120 ? fitQuad.coef[1] : fitLin.coef[1])
        : baseFit.coef[1];
    // Quadratic model coefficient c2 corresponds to 0.5 * accel * tau^2 -> accel = 2 * c2
    const accel =
      mode === "linear"
        ? 0
        : mode === "custom"
        ? customAccel
        : 2 * fitQuad.coef[2];

    const rmse = baseFit.rmse;
    const harmonicFit = mode === "custom" ? fitQuad : baseFit;

    const predictAt = (dec) => {
      const tau = dec - tLast;
      let deseas = beta0 + beta1 * tau + 0.5 * accel * tau * tau;
      if (deseas < PREINDUSTRIAL_PPM) deseas = PREINDUSTRIAL_PPM;
      const seasonal = harmonicFit.evalSeasonal(dec);
      const avg = deseas + seasonal;

      const lev = harmonicFit.leverage(dec);
      const tauPos = Math.max(0, tau);
      const sigmaEff = rmse * Math.sqrt(1 + lev + persistenceGamma * tauPos);
      const margin95 = 1.96 * sigmaEff;
      return {
        dec,
        avg,
        deseas,
        seasonal,
        low95: avg - margin95,
        high95: avg + margin95,
        deseasLow95: deseas - margin95,
        deseasHigh95: deseas + margin95,
        growthRateAtTau: beta1 + accel * tau
      };
    };

    return {
      tLast,
      beta0,
      beta1,
      accel,
      rmse,
      predictAt
    };
  }

  function runBacktest36(completedMonths, options) {
    const holdout = 36;
    if (completedMonths.length <= holdout + 60) {
      return { rmse: null, mae: null, r2: null, count: 0 };
    }
    const prior = completedMonths.slice(0, completedMonths.length - holdout);
    const testSet = completedMonths.slice(completedMonths.length - holdout);
    const trainCount =
      options.trainYears === "all"
        ? prior.length
        : Math.min(prior.length, Number(options.trainYears) * 12);
    const trainSub = prior.slice(prior.length - trainCount);

    const predictor = createScenarioPredictor(
      trainSub,
      options.mode === "custom" ? "quadratic" : options.mode,
      options.customAccel ?? 0,
      0.35
    );

    let sse = 0;
    let sae = 0;
    let sumY = 0;
    for (const m of testSet) sumY += m.avg;
    const meanY = sumY / testSet.length;
    let sst = 0;

    for (const m of testSet) {
      const pred = predictor.predictAt(m.dec).avg;
      const err = m.avg - pred;
      sse += err * err;
      sae += Math.abs(err);
      const dy = m.avg - meanY;
      sst += dy * dy;
    }

    return {
      rmse: Math.sqrt(sse / testSet.length),
      mae: sae / testSet.length,
      r2: sst > 0 ? 1 - sse / sst : 0,
      count: testSet.length
    };
  }

  function buildForecastAndBacktest(completedMonths, options = {}) {
    const trainYears = options.trainYears ?? "15";
    const mode = options.mode ?? "quadratic";
    const horizonYears = Number(options.horizonYears ?? 10);
    const customAccel = Number(options.customAccel ?? 0);

    const trainCount =
      trainYears === "all"
        ? completedMonths.length
        : Math.min(completedMonths.length, Number(trainYears) * 12);
    const trainMonths = completedMonths.slice(completedMonths.length - trainCount);

    const gamma = calibratePersistenceGamma(completedMonths, trainYears);
    const predictor = createScenarioPredictor(trainMonths, mode, customAccel, gamma);

    const last = completedMonths[completedMonths.length - 1];
    const totalForecastMonths = horizonYears * 12;
    const scanMonths = Math.max(totalForecastMonths, 60 * 12); // Scan up to 60y for milestone table

    const forecast = [];
    const milestoneCrossings = MILESTONES.map((target) => ({
      target,
      seasonalHit: null,
      deseasHit: null
    }));

    let curY = last.y;
    let curM = last.m;

    for (let step = 1; step <= scanMonths; step++) {
      curM += 1;
      if (curM > 12) {
        curM = 1;
        curY += 1;
      }
      const decMid = curY + (curM - 0.5) / 12;
      const p = predictor.predictAt(decMid);
      const row = {
        y: curY,
        m: curM,
        key: `${curY}-${pad2(curM)}`,
        dec: decMid,
        avg: p.avg,
        deseas: p.deseas,
        seasonal: p.seasonal,
        low95: p.low95,
        high95: p.high95,
        deseasLow95: p.deseasLow95,
        deseasHigh95: p.deseasHigh95,
        growthRate: p.growthRateAtTau
      };

      if (step <= totalForecastMonths) {
        forecast.push(row);
      }

      for (const mc of milestoneCrossings) {
        if (!mc.seasonalHit && row.avg >= mc.target) {
          mc.seasonalHit = { y: curY, m: curM, key: row.key, ppm: row.avg };
        }
        if (!mc.deseasHit && row.deseas >= mc.target) {
          mc.deseasHit = { y: curY, m: curM, key: row.key, ppm: row.deseas };
        }
      }
    }

    // Annual projected growth rates for Chart 3 (combine obs + forecast so partial current year e.g. 2026 completes)
    const combinedYearMap = new Map();
    for (const m of completedMonths) {
      if (!combinedYearMap.has(m.y)) combinedYearMap.set(m.y, []);
      combinedYearMap.get(m.y).push(m.deseas);
    }
    for (const f of forecast) {
      if (!combinedYearMap.has(f.y)) combinedYearMap.set(f.y, []);
      combinedYearMap.get(f.y).push(f.deseas);
    }

    let lastFullHistYear = last.y;
    if ((completedMonths.filter((x) => x.y === last.y)).length < 12) {
      lastFullHistYear = last.y - 1;
    }

    const forecastGrowth = [];
    let prevMean =
      (combinedYearMap.get(lastFullHistYear) || []).reduce((s, v) => s + v, 0) / 12;

    const sortedFYears = Array.from(combinedYearMap.keys())
      .filter((y) => y > lastFullHistYear)
      .sort((a, b) => a - b);
    for (const fy of sortedFYears) {
      const vals = combinedYearMap.get(fy);
      if (vals.length === 12) {
        const curMean = vals.reduce((s, v) => s + v, 0) / 12;
        if (Number.isFinite(prevMean)) {
          forecastGrowth.push({ y: fy, growth: curMean - prevMean });
        }
        prevMean = curMean;
      }
    }

    const backtest = runBacktest36(completedMonths, { trainYears, mode, customAccel });

    return {
      predictor,
      forecast,
      forecastGrowth,
      milestoneCrossings,
      backtest,
      trainStartKey: trainMonths[0].key,
      trainEndKey: last.key
    };
  }

  /* ------------------------------------------------------------------------
     Browser UI Controller (Runs only when DOM exists)
     ------------------------------------------------------------------------ */
  if (typeof document !== "undefined") {
    const state = {
      lang: "zh-Hant",
      rawText: "",
      sourceKey: "snapshot",
      importedFileName: "",
      sourceKind: "offline",
      daily: [],
      weekly: [],
      monthly: [],
      partialCurrentMonth: null,
      seasonalProfiles: null,
      annualGrowth: [],
      meta: null,
      forecastResult: null,
      rangePreset: "15y_forecast",
      viewMinDec: null,
      viewMaxDec: null,
      layers: {
        daily: true,
        weekly: true,
        monthly: true,
        deseas: true,
        forecast: true
      },
      forecastOpts: {
        trainYears: "15",
        mode: "quadratic",
        horizonYears: 10,
        customAccel: 0
      },
      tableView: "forecast",
      tableFilter: ""
    };

    const $ = (id) => document.getElementById(id);

    function t(key, params = null) {
      const dict = I18N[state.lang] || I18N["zh-Hant"];
      let val = dict[key] ?? I18N["zh-Hant"][key] ?? key;
      if (params && typeof val === "string") {
        val = val.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : ""));
      }
      return val;
    }

    function getSourceLabel() {
      if (state.sourceKey === "live") return t("sourceLive");
      if (state.sourceKey === "cached") return t("sourceCached");
      if (state.sourceKey === "localTxt") return t("sourceLocalTxt");
      if (state.sourceKey === "imported") return t("sourceImported", { name: state.importedFileName });
      return t("sourceSnapshot");
    }

    function getMonthName(m) {
      return (t("monthLabels")[m - 1] || String(m));
    }

    function getSeasonalLabel(profile, compact = false) {
      if (compact) {
        return t("seasCompact", {
          s: profile.startY,
          e: String(profile.endY).slice(-2)
        });
      }
      const key = profile.kind === "early" ? "seasEarlyFull" : profile.kind === "mid" ? "seasMidFull" : "seasRecentFull";
      return t(key, { s: profile.startY, e: profile.endY });
    }

    function detectInitialLang() {
      try {
        const q = new URLSearchParams(location.search).get("lang");
        if (q === "en") return "en";
        if (q === "zh" || q === "zh-Hant") return "zh-Hant";
        const saved = localStorage.getItem(STORAGE_LANG_KEY);
        if (saved === "en" || saved === "zh-Hant") return saved;
      } catch {}
      return "zh-Hant";
    }

    function applyLanguage(lang, { persist = true, rerender = true } = {}) {
      state.lang = lang === "en" ? "en" : "zh-Hant";
      document.documentElement.lang = state.lang;
      document.title = t("docTitle");
      const descMeta = document.querySelector('meta[name="description"]');
      if (descMeta) descMeta.content = t("docDesc");

      document.querySelectorAll("[data-i18n]").forEach((el) => {
        el.textContent = t(el.dataset.i18n);
      });
      document.querySelectorAll("[data-i18n-html]").forEach((el) => {
        el.innerHTML = t(el.dataset.i18nHtml);
      });
      document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
        el.setAttribute("aria-label", t(el.dataset.i18nAria));
      });
      document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
        el.placeholder = t(el.dataset.i18nPlaceholder);
      });

      const langBtn = $("lang-toggle-btn");
      if (langBtn) {
        langBtn.textContent = state.lang === "en" ? "中文" : "EN";
        langBtn.setAttribute(
          "aria-label",
          state.lang === "en" ? "切換至繁體中文介面" : "Switch interface to English"
        );
      }

      if (persist) {
        try {
          localStorage.setItem(STORAGE_LANG_KEY, state.lang);
        } catch {}
      }

      if (rerender && state.daily.length && state.forecastResult) {
        updateHeaderStatus();
        updateKpis();
        updateForecastPanels();
        renderDataTable();
        redrawAllCharts();
      }
    }

    function getThemeColors() {
      const cs = getComputedStyle(document.documentElement);
      const pick = (name, fb) => cs.getPropertyValue(name).trim() || fb;
      const metaVal = document.querySelector('meta[name="color-scheme"]')?.content;
      const isDark =
        metaVal === "dark" ||
        (metaVal !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
      const suffix = isDark ? "-dark" : "-light";
      return {
        isDark,
        bg: pick(`--surface${suffix}`, isDark ? "#121b2e" : "#ffffff"),
        bgMuted: pick(`--surface-muted${suffix}`, isDark ? "#18233a" : "#f7f9fc"),
        border: pick(`--border${suffix}`, isDark ? "#253451" : "#d5dfec"),
        text: pick(`--text${suffix}`, isDark ? "#e6edf7" : "#0f172a"),
        textMuted: pick(`--text-muted${suffix}`, isDark ? "#9fb0c9" : "#475569"),
        brand: pick(`--brand${suffix}`, isDark ? "#5cb3ff" : "#0b5cab"),
        accent: pick(`--accent${suffix}`, isDark ? "#4ad7c4" : "#0d7a6f"),
        danger: pick(`--danger${suffix}`, isDark ? "#ff7a6b" : "#c8332b"),
        interp: pick(`--interp${suffix}`, isDark ? "#63a4ff" : "#1d6fe8"),
        warning: pick(`--warning${suffix}`, isDark ? "#f5b951" : "#b45309"),
        dailyDot: isDark ? "rgba(74, 222, 128, 0.78)" : "rgba(22, 163, 74, 0.72)",
        weeklyLine: isDark ? "#fbbf24" : "#d97706",
        monthlyLine: isDark ? "#f87171" : "#dc2626",
        deseasLine: isDark ? "#f8fafc" : "#0f172a",
        bandFill: isDark ? "rgba(74, 215, 196, 0.16)" : "rgba(13, 122, 111, 0.14)",
        eruptionFill: isDark ? "rgba(245, 185, 81, 0.10)" : "rgba(180, 83, 9, 0.08)"
      };
    }

    function applyThemeToggle() {
      const meta = document.querySelector('meta[name="color-scheme"]');
      if (!meta) return;
      const sysDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      const sysScheme = sysDark ? "dark" : "light";
      const curAttr = meta.content;
      const rendered = curAttr === "dark" || curAttr === "light" ? curAttr : sysScheme;
      const target = rendered === "dark" ? "light" : "dark";

      try {
        if (target === sysScheme) {
          localStorage.removeItem("color-scheme");
          meta.content = "light dark";
        } else {
          localStorage.setItem("color-scheme", target);
          meta.content = target;
        }
      } catch {
        meta.content = target === sysScheme ? "light dark" : target;
      }
      redrawAllCharts();
    }

    function setupCanvasSize(canvas) {
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const w = Math.max(240, Math.floor(rect.width));
      const h = Math.max(200, Math.floor(rect.height));
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { ctx, w, h };
    }

    function computeNiceTicks(minVal, maxVal, maxTicks = 6) {
      const span = Math.max(1e-6, maxVal - minVal);
      const rawStep = span / maxTicks;
      const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
      const norm = rawStep / mag;
      let niceStep = mag;
      if (norm > 5) niceStep = 10 * mag;
      else if (norm > 2) niceStep = 5 * mag;
      else if (norm > 1) niceStep = 2 * mag;

      const start = Math.ceil(minVal / niceStep) * niceStep;
      const ticks = [];
      for (let v = start; v <= maxVal + niceStep * 0.001; v += niceStep) {
        ticks.push(Number(v.toFixed(6)));
      }
      return { ticks, step: niceStep };
    }

    function applyRangePreset(preset) {
      state.rangePreset = preset;
      document.querySelectorAll("[data-range]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.range === preset);
      });

      const lastDailyDec = state.daily[state.daily.length - 1].dec;
      const firstDailyDec = state.daily[0].dec;
      const lastForecastDec =
        state.forecastResult.forecast[state.forecastResult.forecast.length - 1].dec;

      if (preset === "31d") {
        state.viewMinDec = lastDailyDec - 32 / 365.25;
        state.viewMaxDec = lastDailyDec + 2 / 365.25;
      } else if (preset === "1y") {
        state.viewMinDec = lastDailyDec - 1.05;
        state.viewMaxDec = lastDailyDec + 0.05;
      } else if (preset === "5y") {
        state.viewMinDec = lastDailyDec - 5.2;
        state.viewMaxDec = lastDailyDec + 0.2;
      } else if (preset === "all_hist") {
        state.viewMinDec = firstDailyDec - 0.5;
        state.viewMaxDec = lastDailyDec + 0.5;
      } else if (preset === "15y_forecast") {
        state.viewMinDec = lastDailyDec - 15;
        state.viewMaxDec = lastForecastDec + 0.4;
      } else {
        state.viewMinDec = firstDailyDec - 0.5;
        state.viewMaxDec = lastForecastDec + 0.5;
      }
      drawMainChart();
    }

    /* ----------------------------------------------------------------------
       Chart 1: Main Keeling Curve + Forecast
       ---------------------------------------------------------------------- */
    let mainHitCache = null;

    function drawMainChart(hoverX = null) {
      const canvas = $("main-chart");
      if (!canvas || !state.daily.length || !state.forecastResult) return;
      const { ctx, w, h } = setupCanvasSize(canvas);
      const colors = getThemeColors();

      ctx.fillStyle = colors.bgMuted;
      ctx.fillRect(0, 0, w, h);

      const isCompact = w < 480;
      const pad = { top: 22, right: isCompact ? 10 : 20, bottom: 34, left: isCompact ? 46 : 60 };
      const plotW = Math.max(40, w - pad.left - pad.right);
      const plotH = Math.max(40, h - pad.top - pad.bottom);

      const xMin = state.viewMinDec ?? state.daily[0].dec;
      const xMax =
        state.viewMaxDec ??
        state.forecastResult.forecast[state.forecastResult.forecast.length - 1].dec;

      let yMin = Infinity;
      let yMax = -Infinity;
      const expandY = (v) => {
        if (v < yMin) yMin = v;
        if (v > yMax) yMax = v;
      };

      if (state.layers.daily) {
        for (const r of state.daily) {
          if (r.dec >= xMin && r.dec <= xMax) expandY(r.val);
        }
      }
      if (state.layers.weekly) {
        for (const wk of state.weekly) {
          if (wk.dec >= xMin && wk.dec <= xMax) expandY(wk.avg);
        }
      }
      if (state.layers.monthly || state.layers.deseas) {
        for (const mo of state.monthly) {
          if (mo.dec >= xMin && mo.dec <= xMax) {
            if (state.layers.monthly) expandY(mo.avg);
            if (state.layers.deseas) expandY(mo.deseas);
          }
        }
      }
      if (state.layers.forecast) {
        for (const f of state.forecastResult.forecast) {
          if (f.dec >= xMin && f.dec <= xMax) {
            expandY(f.low95);
            expandY(f.high95);
          }
        }
      }

      if (!Number.isFinite(yMin) || !Number.isFinite(yMax)) {
        yMin = 320;
        yMax = 470;
      }
      const yPad = Math.max(1.2, (yMax - yMin) * 0.08);
      yMin -= yPad;
      yMax += yPad;

      const xToPx = (x) => pad.left + ((x - xMin) / (xMax - xMin)) * plotW;
      const yToPx = (y) => pad.top + ((yMax - y) / (yMax - yMin)) * plotH;
      const pxToX = (px) => xMin + ((px - pad.left) / plotW) * (xMax - xMin);

      // Grid lines
      ctx.font = `${isCompact ? 11 : 12}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      const yTicks = computeNiceTicks(yMin, yMax, isCompact ? 5 : 6);
      ctx.lineWidth = 1;
      for (const yt of yTicks.ticks) {
        const py = yToPx(yt);
        if (py < pad.top || py > pad.top + plotH) continue;
        ctx.strokeStyle = colors.border;
        ctx.beginPath();
        ctx.moveTo(pad.left, py);
        ctx.lineTo(pad.left + plotW, py);
        ctx.stroke();

        ctx.fillStyle = colors.textMuted;
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(yt.toFixed(yTicks.step < 1 ? 1 : 0), pad.left - 6, py);
      }

      const maxXTicks = isCompact ? 5 : Math.min(9, Math.max(4, Math.floor(plotW / 95)));
      const xTicks = computeNiceTicks(xMin, xMax, maxXTicks);
      for (const xt of xTicks.ticks) {
        const px = xToPx(xt);
        if (px < pad.left || px > pad.left + plotW) continue;
        ctx.strokeStyle = colors.border;
        ctx.beginPath();
        ctx.moveTo(px, pad.top);
        ctx.lineTo(px, pad.top + plotH);
        ctx.stroke();

        ctx.fillStyle = colors.textMuted;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        let lbl = String(Math.round(xt));
        if (xTicks.step < 0.2) {
          const yr = Math.floor(xt);
          const mo = Math.min(12, Math.max(1, Math.floor((xt - yr) * 12) + 1));
          lbl = `${yr}-${pad2(mo)}`;
        } else if (xTicks.step < 1) {
          lbl = xt.toFixed(1);
        }
        ctx.fillText(lbl, px, pad.top + plotH + 8);
      }

      // Y-axis unit label
      ctx.fillStyle = colors.textMuted;
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText("CO₂ (ppm)", pad.left, pad.top - 5);

      // Clip plotting area
      ctx.save();
      ctx.beginPath();
      ctx.rect(pad.left, pad.top, plotW, plotH);
      ctx.clip();

      // Mauna Loa Eruption Callout Band (Nov 29, 2022 – Jul 4, 2023)
      const erStart = 2022.91;
      const erEnd = 2023.51;
      if (erEnd >= xMin && erStart <= xMax) {
        const ex1 = xToPx(Math.max(xMin, erStart));
        const ex2 = xToPx(Math.min(xMax, erEnd));
        ctx.fillStyle = colors.eruptionFill;
        ctx.fillRect(ex1, pad.top, Math.max(2, ex2 - ex1), plotH);
        if (ex2 - ex1 > 16 || xMax - xMin < 25) {
          ctx.fillStyle = colors.textMuted;
          ctx.font = "11px system-ui, sans-serif";
          ctx.textAlign = "left";
          ctx.textBaseline = "top";
          ctx.fillText(isCompact ? t("eruptionShort") : t("eruptionFull"), ex1 + 4, pad.top + 6);
        }
      }

      // Daily points
      if (state.layers.daily) {
        const span = xMax - xMin;
        const rDot = span < 0.4 ? 3.2 : span < 3 ? 2.1 : 1.3;
        ctx.fillStyle = colors.dailyDot;
        for (let i = 0; i < state.daily.length; i++) {
          const d = state.daily[i];
          if (d.dec < xMin || d.dec > xMax) continue;
          const px = xToPx(d.dec);
          const py = yToPx(d.val);
          ctx.beginPath();
          ctx.arc(px, py, rDot, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Weekly line (Sun–Sat)
      if (state.layers.weekly) {
        ctx.strokeStyle = colors.weeklyLine;
        ctx.lineWidth = xMax - xMin < 3 ? 1.8 : 1.15;
        ctx.beginPath();
        let started = false;
        for (let i = 0; i < state.weekly.length; i++) {
          const wk = state.weekly[i];
          if (wk.dec < xMin - 0.1 || wk.dec > xMax + 0.1) continue;
          const px = xToPx(wk.dec);
          const py = yToPx(wk.avg);
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.stroke();
      }

      // NOAA Monthly Mean (red line; interpolated missing months in blue)
      if (state.layers.monthly) {
        ctx.strokeStyle = colors.monthlyLine;
        ctx.lineWidth = 2;
        ctx.beginPath();
        let started = false;
        for (const mo of state.monthly) {
          if (mo.dec < xMin - 0.2 || mo.dec > xMax + 0.2) continue;
          const px = xToPx(mo.dec);
          const py = yToPx(mo.avg);
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.stroke();

        // Plot blue markers for missing/interpolated months per mlo.html
        for (const mo of state.monthly) {
          if (!mo.interpolated || mo.dec < xMin || mo.dec > xMax) continue;
          const px = xToPx(mo.dec);
          const py = yToPx(mo.avg);
          ctx.fillStyle = colors.interp;
          ctx.beginPath();
          ctx.arc(px, py, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = colors.bg;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      // NOAA Deseasonalized Trend (7-year seasonal cycle corrected)
      if (state.layers.deseas) {
        ctx.strokeStyle = colors.deseasLine;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        let started = false;
        for (const mo of state.monthly) {
          if (mo.dec < xMin - 0.2 || mo.dec > xMax + 0.2) continue;
          const px = xToPx(mo.dec);
          const py = yToPx(mo.deseas);
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.stroke();
      }

      // Future Forecast + 95% Prediction Interval Band
      const fc = state.forecastResult.forecast;
      if (state.layers.forecast && fc.length > 0 && fc[fc.length - 1].dec >= xMin && fc[0].dec <= xMax) {
        const lastHist = state.monthly[state.monthly.length - 1];

        // Vertical boundary at end of historical completed months
        if (lastHist.dec >= xMin && lastHist.dec <= xMax) {
          const bx = xToPx(lastHist.dec);
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = colors.textMuted;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(bx, pad.top);
          ctx.lineTo(bx, pad.top + plotH);
          ctx.stroke();
          ctx.restore();
        }

        // 95% PI Shaded Area
        ctx.fillStyle = colors.bandFill;
        ctx.beginPath();
        let firstVis = true;
        const visF = [];
        for (const f of fc) {
          if (f.dec >= xMin - 0.2 && f.dec <= xMax + 0.2) visF.push(f);
        }
        if (visF.length > 0) {
          for (const f of visF) {
            const px = xToPx(f.dec);
            const py = yToPx(f.high95);
            if (firstVis) {
              ctx.moveTo(px, py);
              firstVis = false;
            } else {
              ctx.lineTo(px, py);
            }
          }
          for (let i = visF.length - 1; i >= 0; i--) {
            ctx.lineTo(xToPx(visF[i].dec), yToPx(visF[i].low95));
          }
          ctx.closePath();
          ctx.fill();

          // Forecast seasonal curve (dashed teal)
          ctx.save();
          ctx.setLineDash([6, 4]);
          ctx.strokeStyle = colors.accent;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(xToPx(lastHist.dec), yToPx(lastHist.avg));
          for (const f of visF) {
            ctx.lineTo(xToPx(f.dec), yToPx(f.avg));
          }
          ctx.stroke();

          // Forecast deseasonalized trend (solid/dotted brand)
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = colors.brand;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(xToPx(lastHist.dec), yToPx(lastHist.deseas));
          for (const f of visF) {
            ctx.lineTo(xToPx(f.dec), yToPx(f.deseas));
          }
          ctx.stroke();
          ctx.restore();
        }
      }

      // Hover crosshair
      if (hoverX !== null && hoverX >= pad.left && hoverX <= pad.left + plotW) {
        ctx.strokeStyle = colors.brand;
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(hoverX, pad.top);
        ctx.lineTo(hoverX, pad.top + plotH);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.restore();

      // Plot border
      ctx.strokeStyle = colors.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(pad.left, pad.top, plotW, plotH);

      mainHitCache = { pad, plotW, plotH, xMin, xMax, yMin, yMax, pxToX, xToPx, yToPx };
    }

    function handleMainHover(clientX, clientY) {
      const canvas = $("main-chart");
      const tooltip = $("main-tooltip");
      if (!mainHitCache || !canvas || !tooltip) return;
      const rect = canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      const { pad, plotW, plotH, pxToX, xToPx } = mainHitCache;

      if (px < pad.left || px > pad.left + plotW || py < pad.top || py > pad.top + plotH) {
        tooltip.hidden = true;
        drawMainChart(null);
        return;
      }

      const targetDec = pxToX(px);
      drawMainChart(px);

      // Find nearest forecast or monthly or daily point
      let bestHist = null;
      let bestHistDist = Infinity;
      for (const mo of state.monthly) {
        const d = Math.abs(mo.dec - targetDec);
        if (d < bestHistDist) {
          bestHistDist = d;
          bestHist = mo;
        }
      }

      let bestDaily = null;
      let bestDailyDist = Infinity;
      if (state.layers.daily) {
        for (const dy of state.daily) {
          const d = Math.abs(dy.dec - targetDec);
          if (d < bestDailyDist) {
            bestDailyDist = d;
            bestDaily = dy;
          }
        }
      }

      let bestFc = null;
      let bestFcDist = Infinity;
      if (state.layers.forecast && state.forecastResult) {
        for (const f of state.forecastResult.forecast) {
          const d = Math.abs(f.dec - targetDec);
          if (d < bestFcDist) {
            bestFcDist = d;
            bestFc = f;
          }
        }
      }

      let html = "";
      if (bestFc && bestFcDist < bestHistDist && bestFcDist < 0.15) {
        html = t("tipForecast", {
          y: bestFc.y,
          m: bestFc.m,
          mName: getMonthName(bestFc.m),
          avg: bestFc.avg.toFixed(2),
          deseas: bestFc.deseas.toFixed(2),
          low: bestFc.low95.toFixed(2),
          high: bestFc.high95.toFixed(2),
          rate: `${bestFc.growthRate >= 0 ? "+" : ""}${bestFc.growthRate.toFixed(2)}`
        });
      } else if (bestDaily && (mainHitCache.xMax - mainHitCache.xMin <= 2.0 || bestDailyDist < 0.02)) {
        html =
          t("tipDaily", {
            date: bestDaily.dateStr,
            val: bestDaily.val.toFixed(2)
          }) +
          (bestHist && bestHistDist < 0.09
            ? t("tipDailyMonthlyNote", {
                avg: bestHist.avg.toFixed(2),
                deseas: bestHist.deseas.toFixed(2)
              })
            : "");
      } else if (bestHist) {
        html = t("tipMonthly", {
          y: bestHist.y,
          m: bestHist.m,
          mName: getMonthName(bestHist.m),
          interp: bestHist.interpolated ? t("tipInterpTag") : "",
          avg: bestHist.avg.toFixed(2),
          deseas: bestHist.deseas.toFixed(2),
          days: bestHist.ndays,
          unc: bestHist.unc ? `(±${bestHist.unc.toFixed(2)} ppm)` : ""
        });
      }

      if (!html) {
        tooltip.hidden = true;
        return;
      }

      tooltip.innerHTML = html;
      tooltip.hidden = false;
      const tipW = tooltip.offsetWidth || 220;
      const tipH = tooltip.offsetHeight || 90;
      const stageW = canvas.parentElement.clientWidth;
      const stageH = canvas.parentElement.clientHeight;
      let left = px + 14;
      if (left + tipW > stageW - 8) left = px - tipW - 14;
      left = Math.max(8, left);
      let top = Math.min(Math.max(8, py - tipH / 2), stageH - tipH - 8);
      tooltip.style.left = `${left}px`;
      tooltip.style.top = `${top}px`;
      void xToPx;
    }

    /* ----------------------------------------------------------------------
       Chart 2: 7-Year Seasonal Cycle Comparison (Jan–Dec)
       ---------------------------------------------------------------------- */
    function drawSeasonalChart(hoverMonthIdx = null) {
      const canvas = $("seasonal-chart");
      if (!canvas || !state.seasonalProfiles) return;
      const { ctx, w, h } = setupCanvasSize(canvas);
      const colors = getThemeColors();

      ctx.fillStyle = colors.bgMuted;
      ctx.fillRect(0, 0, w, h);

      const isCompact = w < 480;
      const profiles = [
        { ...state.seasonalProfiles.early, label: getSeasonalLabel(state.seasonalProfiles.early, isCompact), color: colors.textMuted, dash: [4, 4] },
        { ...state.seasonalProfiles.mid, label: getSeasonalLabel(state.seasonalProfiles.mid, isCompact), color: colors.brand, dash: [] },
        { ...state.seasonalProfiles.recent, label: getSeasonalLabel(state.seasonalProfiles.recent, isCompact), color: colors.danger, dash: [] }
      ];

      const leftPad = isCompact ? 42 : 54;
      const rightPad = isCompact ? 12 : 20;
      ctx.font = "11px system-ui, sans-serif";
      const legendItems = profiles.map((p) => ({
        ...p,
        itemW: ctx.measureText(p.label).width + 32
      }));
      const totalLegendW = legendItems.reduce((s, it) => s + it.itemW, 0);
      const legendRows = totalLegendW > w - leftPad - rightPad ? 2 : 1;

      const pad = { top: legendRows === 2 ? 46 : 34, right: rightPad, bottom: 34, left: leftPad };
      const plotW = Math.max(40, w - pad.left - pad.right);
      const plotH = Math.max(40, h - pad.top - pad.bottom);

      let yMin = -5;
      let yMax = 5;
      for (const p of profiles) {
        for (const v of p.values) {
          if (v - 0.6 < yMin) yMin = v - 0.6;
          if (v + 0.6 > yMax) yMax = v + 0.6;
        }
      }

      const xToPx = (mIdx) => pad.left + (mIdx / 11) * plotW;
      const yToPx = (y) => pad.top + ((yMax - y) / (yMax - yMin)) * plotH;

      // Grid + zero baseline
      const yTicks = computeNiceTicks(yMin, yMax, 5);
      ctx.font = `${isCompact ? 10.5 : 11.5}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      for (const yt of yTicks.ticks) {
        const py = yToPx(yt);
        if (py < pad.top || py > pad.top + plotH) continue;
        ctx.strokeStyle = yt === 0 ? colors.textMuted : colors.border;
        ctx.lineWidth = yt === 0 ? 1.3 : 1;
        ctx.beginPath();
        ctx.moveTo(pad.left, py);
        ctx.lineTo(pad.left + plotW, py);
        ctx.stroke();

        ctx.fillStyle = colors.textMuted;
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText((yt > 0 ? "+" : "") + yt.toFixed(1), pad.left - 6, py);
      }

      const monthNames = t("monthLabels");
      for (let m = 0; m < 12; m++) {
        const px = xToPx(m);
        ctx.strokeStyle = colors.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, pad.top);
        ctx.lineTo(px, pad.top + plotH);
        ctx.stroke();

        if (!isCompact || m % 2 === 0 || m === 11) {
          ctx.fillStyle = colors.textMuted;
          ctx.textAlign = "center";
          ctx.textBaseline = "top";
          ctx.fillText(monthNames[m], px, pad.top + plotH + 8);
        }
      }

      // Top inline legend (wraps safely on narrow screens)
      let lx = pad.left;
      let ly = 14;
      ctx.font = "11px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      for (const p of legendItems) {
        if (lx + p.itemW > w - pad.right && lx > pad.left) {
          lx = pad.left;
          ly += 17;
        }
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.4;
        ctx.setLineDash(p.dash);
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + 16, ly);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = colors.text;
        ctx.fillText(p.label, lx + 21, ly);
        lx += p.itemW;
      }

      // Lines & dots
      for (const p of profiles) {
        ctx.save();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.4;
        ctx.setLineDash(p.dash);
        ctx.beginPath();
        for (let m = 0; m < 12; m++) {
          const px = xToPx(m);
          const py = yToPx(p.values[m]);
          if (m === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = p.color;
        for (let m = 0; m < 12; m++) {
          ctx.beginPath();
          ctx.arc(xToPx(m), yToPx(p.values[m]), hoverMonthIdx === m ? 4.8 : 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.strokeStyle = colors.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(pad.left, pad.top, plotW, plotH);
      canvas._seasGeom = { padLeft: pad.left, padRight: pad.right };
    }

    /* ----------------------------------------------------------------------
       Chart 3: Annual CO₂ Growth Rate (Historical + Forecast)
       ---------------------------------------------------------------------- */
    function drawGrowthChart(hoverIdx = null) {
      const canvas = $("growth-chart");
      if (!canvas || !state.annualGrowth.length || !state.forecastResult) return;
      const { ctx, w, h } = setupCanvasSize(canvas);
      const colors = getThemeColors();

      ctx.fillStyle = colors.bgMuted;
      ctx.fillRect(0, 0, w, h);

      const combined = [
        ...state.annualGrowth.map((d) => ({ ...d, isForecast: false })),
        ...state.forecastResult.forecastGrowth.map((d) => ({ ...d, isForecast: true }))
      ];

      const isCompact = w < 460;
      const pad = { top: 28, right: isCompact ? 12 : 18, bottom: 34, left: isCompact ? 40 : 50 };
      const plotW = Math.max(40, w - pad.left - pad.right);
      const plotH = Math.max(40, h - pad.top - pad.bottom);

      let yMin = 0;
      let yMax = 4.2;
      for (const item of combined) {
        if (item.growth - 0.3 < yMin) yMin = item.growth - 0.3;
        if (item.growth + 0.4 > yMax) yMax = item.growth + 0.4;
      }

      const barW = Math.max(2, plotW / combined.length - 1.5);
      const xToPx = (idx) => pad.left + ((idx + 0.5) / combined.length) * plotW;
      const yToPx = (y) => pad.top + ((yMax - y) / (yMax - yMin)) * plotH;

      const yTicks = computeNiceTicks(yMin, yMax, 5);
      ctx.font = `${isCompact ? 10.5 : 11.5}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      for (const yt of yTicks.ticks) {
        const py = yToPx(yt);
        if (py < pad.top || py > pad.top + plotH) continue;
        ctx.strokeStyle = yt === 0 ? colors.textMuted : colors.border;
        ctx.lineWidth = yt === 0 ? 1.3 : 1;
        ctx.beginPath();
        ctx.moveTo(pad.left, py);
        ctx.lineTo(pad.left + plotW, py);
        ctx.stroke();

        ctx.fillStyle = colors.textMuted;
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(yt.toFixed(1), pad.left - 6, py);
      }

      // Draw bars
      const yZero = yToPx(0);
      const labelModulo = isCompact ? 15 : 10;
      let lastLabelX = -Infinity;
      for (let i = 0; i < combined.length; i++) {
        const item = combined[i];
        const cx = xToPx(i);
        const py = yToPx(item.growth);
        const top = Math.min(yZero, py);
        const barH = Math.max(1, Math.abs(py - yZero));
        ctx.fillStyle = item.isForecast
          ? hoverIdx === i
            ? colors.accent
            : "rgba(13, 122, 111, 0.55)"
          : hoverIdx === i
          ? colors.warning
          : colors.brand;
        ctx.fillRect(cx - barW / 2, top, barW, barH);

        const isCandidate = item.y % labelModulo === 0 || i === 0 || i === combined.length - 1;
        if (isCandidate && cx - lastLabelX >= 36) {
          ctx.fillStyle = colors.textMuted;
          ctx.textAlign = "center";
          ctx.textBaseline = "top";
          ctx.fillText(String(item.y), cx, pad.top + plotH + 8);
          lastLabelX = cx;
        }
      }

      // Legend (dynamically spaced)
      ctx.font = "11px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const obsLbl = isCompact ? t("growthLegendObsShort") : t("growthLegendObs");
      const fcLbl = isCompact ? t("growthLegendFcShort") : t("growthLegendFc");
      ctx.fillStyle = colors.brand;
      ctx.fillRect(pad.left, 10, 12, 10);
      ctx.fillStyle = colors.text;
      ctx.fillText(obsLbl, pad.left + 16, 15);
      const secondX = pad.left + 16 + ctx.measureText(obsLbl).width + 16;
      ctx.fillStyle = colors.accent;
      ctx.fillRect(secondX, 10, 12, 10);
      ctx.fillStyle = colors.text;
      ctx.fillText(fcLbl, secondX + 16, 15);

      ctx.strokeStyle = colors.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(pad.left, pad.top, plotW, plotH);

      canvas._growthCombined = combined;
      canvas._growthGeom = { pad, plotW, plotH };
    }

    function redrawAllCharts() {
      drawMainChart();
      drawSeasonalChart();
      drawGrowthChart();
    }

    /* ----------------------------------------------------------------------
       5. Dashboard UI Updates (KPIs, Milestones, Target Lookup, Table)
       ---------------------------------------------------------------------- */
    function updateKpis() {
      const lastDaily = state.daily[state.daily.length - 1];
      const oneYrTarget = lastDaily.dec - 1.0;
      let yrAgoDaily = state.daily[0];
      let minDiff = Infinity;
      for (const r of state.daily) {
        const diff = Math.abs(r.dec - oneYrTarget);
        if (diff < minDiff) {
          minDiff = diff;
          yrAgoDaily = r;
        }
      }
      const dailyYoY = lastDaily.val - yrAgoDaily.val;
      $("kpi-daily-val").textContent = `${lastDaily.val.toFixed(2)} ppm`;
      $("kpi-daily-sub").textContent = t("kpiDailySub", {
        date: lastDaily.dateStr,
        delta: `${dailyYoY >= 0 ? "+" : ""}${dailyYoY.toFixed(2)}`
      });

      const lastMo = state.monthly[state.monthly.length - 1];
      const prevYrMo = state.monthly[state.monthly.length - 13] || state.monthly[0];
      const moYoY = lastMo.avg - prevYrMo.avg;
      $("kpi-monthly-val").textContent = `${lastMo.avg.toFixed(2)} ppm`;
      const partialNote = state.partialCurrentMonth
        ? t("kpiPartialNote", {
            key: state.partialCurrentMonth.key,
            days: state.partialCurrentMonth.ndays,
            avg: state.partialCurrentMonth.rawAvg.toFixed(2)
          })
        : "";
      $("kpi-monthly-sub").textContent = t("kpiMonthlySub", {
        key: lastMo.key,
        days: lastMo.ndays,
        delta: `${moYoY >= 0 ? "+" : ""}${moYoY.toFixed(2)}`,
        partial: partialNote
      });

      const trendYoY = lastMo.deseas - prevYrMo.deseas;
      const over280 = lastMo.deseas - PREINDUSTRIAL_PPM;
      const pct280 = (over280 / PREINDUSTRIAL_PPM) * 100;
      $("kpi-deseas-val").textContent = `${lastMo.deseas.toFixed(2)} ppm`;
      $("kpi-deseas-sub").textContent = t("kpiDeseasSub", {
        growth: trendYoY.toFixed(2),
        pct: pct280.toFixed(1)
      });

      const fc = state.forecastResult.forecast;
      const idx10 = Math.min(fc.length - 1, 119);
      const fcEnd = fc[fc.length - 1];
      const horizonY = state.forecastOpts.horizonYears;
      const targetPt = horizonY === 10 ? fc[idx10] : fcEnd;
      $("kpi-forecast-label").textContent = t("kpiForecastLabel", {
        years: horizonY,
        key: targetPt.key
      });
      $("kpi-forecast-val").textContent = `${targetPt.deseas.toFixed(1)} ppm`;
      $("kpi-forecast-sub").textContent = t("kpiForecastSub", {
        avg: targetPt.avg.toFixed(1),
        low: targetPt.low95.toFixed(1),
        high: targetPt.high95.toFixed(1)
      });
    }

    function updateForecastPanels() {
      const fr = state.forecastResult;
      const p = fr.predictor;
      const modeName =
        state.forecastOpts.mode === "quadratic"
          ? t("modeNameQuad")
          : state.forecastOpts.mode === "linear"
          ? t("modeNameLin")
          : t("modeNameCustom");

      $("equation-summary").innerHTML = t("equationHtml", {
        mode: modeName,
        start: fr.trainStartKey,
        end: fr.trainEndKey,
        b0: p.beta0.toFixed(2),
        b1: `${p.beta1 >= 0 ? "+" : ""}${p.beta1.toFixed(3)}`,
        acc: `${p.accel >= 0 ? "+" : ""}${p.accel.toFixed(4)}`,
        rmse: p.rmse.toFixed(2)
      });

      const bt = fr.backtest;
      $("backtest-badge").textContent =
        bt.count > 0
          ? t("backtestOk", {
              rmse: bt.rmse.toFixed(2),
              mae: bt.mae.toFixed(2),
              r2: bt.r2.toFixed(3)
            })
          : t("backtestInsufficient");

      const mGrid = $("milestones-grid");
      mGrid.innerHTML = fr.milestoneCrossings
        .map((mc) => {
          const sTxt = mc.seasonalHit
            ? t("ymFormat", { y: mc.seasonalHit.y, m: mc.seasonalHit.m, mName: getMonthName(mc.seasonalHit.m) })
            : t("notReached60");
          const dTxt = mc.deseasHit
            ? t("ymFormat", { y: mc.deseasHit.y, m: mc.deseasHit.m, mName: getMonthName(mc.deseasHit.m) })
            : t("notReached60");
          const pct = (((mc.target - PREINDUSTRIAL_PPM) / PREINDUSTRIAL_PPM) * 100).toFixed(1);
          return `
            <div class="milestone-card">
              <div class="milestone-ppm">${mc.target} ppm <small>(+${pct}%)</small></div>
              <div>${t("milestoneSeasonal", { hit: sTxt })}</div>
              <div class="milestone-detail">${t("milestoneDeseas", { hit: dTxt })}</div>
            </div>
          `;
        })
        .join("");

      populateTargetYearOptions();
      updateTargetLookup();
    }

    function populateTargetYearOptions() {
      const sel = $("target-year-select");
      const lastY = state.monthly[state.monthly.length - 1].y;
      const fcEndY = state.forecastResult.forecast[state.forecastResult.forecast.length - 1].y;
      const prevSelected = Number(sel.value) || Math.min(fcEndY, lastY + 5);
      sel.innerHTML = "";
      for (let y = lastY + 1; y <= Math.max(fcEndY, lastY + 35); y++) {
        const opt = document.createElement("option");
        opt.value = String(y);
        opt.textContent = t("yearOption", { y });
        if (y === prevSelected) opt.selected = true;
        sel.appendChild(opt);
      }
    }

    function updateTargetLookup() {
      const y = Number($("target-year-select").value);
      const m = Number($("target-month-select").value);
      if (!y || !m || !state.forecastResult) return;
      const decMid = y + (m - 0.5) / 12;
      const pred = state.forecastResult.predictor.predictAt(decMid);
      const lastMo = state.monthly[state.monthly.length - 1];
      const deltaToday = pred.deseas - lastMo.deseas;
      const over280 = pred.deseas - PREINDUSTRIAL_PPM;
      const pct280 = ((over280 / PREINDUSTRIAL_PPM) * 100).toFixed(1);

      $("target-lookup-result").innerHTML = t("lookupResultHtml", {
        y,
        m,
        mName: getMonthName(m),
        avg: pred.avg.toFixed(2),
        deseas: pred.deseas.toFixed(2),
        delta: `${deltaToday >= 0 ? "+" : ""}${deltaToday.toFixed(2)}`,
        low: pred.low95.toFixed(2),
        high: pred.high95.toFixed(2),
        over280: over280.toFixed(2),
        pct: pct280
      });
    }

    /* ----------------------------------------------------------------------
       6. Responsive Table Rendering & CSV Export
       ---------------------------------------------------------------------- */
    function getTableDataset() {
      const filter = state.tableFilter.trim().toLowerCase();
      if (state.tableView === "forecast") {
        const rows = state.forecastResult.forecast.filter((r) => !filter || r.key.includes(filter));
        return {
          caption: t("tableCapForecast", { n: rows.length }),
          headers: t("tableHeadersForecast"),
          rows: rows.map((r) => ({
            key: r.key,
            interpolated: false,
            cells: [
              r.avg.toFixed(2),
              r.deseas.toFixed(2),
              r.low95.toFixed(2),
              r.high95.toFixed(2),
              `${r.growthRate >= 0 ? "+" : ""}${r.growthRate.toFixed(2)}`
            ]
          }))
        };
      }
      if (state.tableView === "monthly") {
        const rev = [...state.monthly].reverse().filter((r) => !filter || r.key.includes(filter));
        return {
          caption: t("tableCapMonthly", { n: rev.length }),
          headers: t("tableHeadersMonthly"),
          rows: rev.map((r) => ({
            key: r.key,
            interpolated: r.interpolated,
            cells: [
              r.avg.toFixed(2),
              r.deseas.toFixed(2),
              r.interpolated ? t("tableMissingDays") : String(r.ndays),
              r.rawAvg !== null ? r.rawAvg.toFixed(2) : "—",
              r.interpolated ? t("tableStatusInterp") : t("tableStatusObs")
            ]
          }))
        };
      }
      const recentDaily = state.daily
        .slice(-365)
        .reverse()
        .filter((r) => !filter || r.dateStr.includes(filter));
      return {
        caption: t("tableCapDaily", { n: recentDaily.length }),
        headers: t("tableHeadersDaily"),
        rows: recentDaily.map((r) => ({
          key: r.dateStr,
          interpolated: false,
          cells: [r.val.toFixed(2), r.dec.toFixed(4), String(r.y), pad2(r.m), pad2(r.d)]
        }))
      };
    }

    function renderDataTable() {
      const dataset = getTableDataset();
      const table = $("data-table");
      $("data-table-caption").textContent = dataset.caption;

      // Update CSS variables for @container (width < 600px) stacked card labels
      for (let i = 1; i < dataset.headers.length; i++) {
        table.style.setProperty(`--label-${i + 1}`, JSON.stringify(dataset.headers[i]));
      }

      $("data-table-head").innerHTML = `<tr>${dataset.headers
        .map((h) => `<th scope="col">${h}</th>`)
        .join("")}</tr>`;

      const maxDisplay = 450;
      const slice = dataset.rows.slice(0, maxDisplay);
      $("data-table-body").innerHTML = slice
        .map(
          (row) =>
            `<tr class="${row.interpolated ? "row-interpolated" : ""}"><th scope="row">${row.key}</th>${row.cells
              .map((c) => `<td>${c}</td>`)
              .join("")}</tr>`
        )
        .join("");
    }

    function downloadTextFile(filename, content, mime = "text/plain;charset=utf-8") {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    /* ----------------------------------------------------------------------
       7. Master Computation & Data Loading (Offline Snapshot + Live NOAA)
       ---------------------------------------------------------------------- */
    function ingestRawText(rawText, sourceKey, sourceKind, importedName = "") {
      const parsed = parseNoaaDailyTxt(rawText);
      const weekly = computeWeeklySeries(parsed.daily);
      const monthlyRes = computeNoaaMonthlyAndSeasonal(parsed.daily);

      state.rawText = rawText;
      state.sourceKey = sourceKey;
      state.importedFileName = importedName;
      state.sourceKind = sourceKind;
      state.daily = parsed.daily;
      state.weekly = weekly;
      state.monthly = monthlyRes.months;
      state.partialCurrentMonth = monthlyRes.partialCurrentMonth;
      state.seasonalProfiles = monthlyRes.seasonalProfiles;
      state.annualGrowth = monthlyRes.annualGrowth;
      state.meta = parsed.meta;

      recomputeForecast();
      applyRangePreset(state.rangePreset);
      updateHeaderStatus();
    }

    function recomputeForecast() {
      state.forecastResult = buildForecastAndBacktest(state.monthly, state.forecastOpts);
      updateKpis();
      updateForecastPanels();
      renderDataTable();
      redrawAllCharts();
    }

    function updateHeaderStatus() {
      const badge = $("data-source-badge");
      badge.textContent = getSourceLabel();
      badge.dataset.state = state.sourceKind;
      const fcInfo = state.meta.fileCreation ? `${t("fileCreationPrefix")}${state.meta.fileCreation}` : "";
      $("sync-status-text").textContent = "";
      $("coverage-meta-text").textContent = t("coverageMeta", {
        count: state.meta.recordCount.toLocaleString(),
        first: state.meta.firstDate,
        last: state.meta.lastDate,
        months: state.monthly.length
      });
      if (fcInfo) badge.title = fcInfo;
    }

    async function syncLiveNoaa(manualTrigger = false) {
      const btn = $("sync-noaa-btn");
      btn.disabled = true;
      if (manualTrigger) {
        $("sync-status-text").textContent = t("syncingMsg");
      }
      try {
        const res = await fetch(NOAA_DAILY_URL, { cache: "no-cache" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const liveText = await res.text();
        const probe = parseNoaaDailyTxt(liveText);
        if (state.rawText && liveText === state.rawText) {
          state.sourceKey = "live";
          state.sourceKind = "live";
          updateHeaderStatus();
        } else if (!state.meta || probe.meta.lastDate >= state.meta.lastDate) {
          ingestRawText(liveText, "live", "live");
          try {
            localStorage.setItem(STORAGE_RAW_KEY, liveText);
            localStorage.setItem(
              STORAGE_META_KEY,
              JSON.stringify({ lastDate: probe.meta.lastDate, syncedAt: new Date().toISOString() })
            );
          } catch {
            // Ignore localStorage quota restrictions
          }
        } else if (manualTrigger) {
          updateHeaderStatus();
        }
      } catch (err) {
        if (manualTrigger) {
          $("sync-status-text").textContent = t("syncFailedMsg", { err: err.message });
        }
      } finally {
        btn.disabled = false;
      }
    }

    function boot() {
      applyLanguage(detectInitialLang(), { persist: false, rerender: false });

      // 1. Load cached live text or built-in offline snapshot immediately (works on file:// & offline)
      let initialText = "";
      let initialKey = "snapshot";
      let initialKind = "offline";

      try {
        const cached = localStorage.getItem(STORAGE_RAW_KEY);
        if (cached && cached.length > 50000) {
          initialText = cached;
          initialKey = "cached";
          initialKind = "live";
        }
      } catch {}

      if (!initialText && globalScope.NOAA_CO2_DAILY_SNAPSHOT?.rawText) {
        initialText = globalScope.NOAA_CO2_DAILY_SNAPSHOT.rawText;
        initialKey = "snapshot";
        initialKind = "offline";
      }

      if (initialText) {
        ingestRawText(initialText, initialKey, initialKind);
      } else {
        fetch("./co2_daily_mlo.txt")
          .then((r) => r.text())
          .then((txt) => ingestRawText(txt, "localTxt", "offline"));
      }

      // 2. Non-blocking live NOAA CORS check if online
      if (navigator.onLine !== false) {
        syncLiveNoaa(false);
      }

      // 3. Register Service Worker only over HTTP/HTTPS (for GitHub Pages offline caching)
      if ("serviceWorker" in navigator && (location.protocol === "https:" || location.protocol === "http:")) {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
      }

      bindEvents();
      initTabs();
    }

    function initTabs() {
      const tablist = document.querySelector(".tablist");
      if (!tablist) return;
      const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
      const panels = Array.from(document.querySelectorAll('.tabpanels > [role="tabpanel"]'));
      const panelsWithoutControls = new Set(["panel-diagnostics", "panel-method"]);

      const selectTab = (targetTab, { scroll = true } = {}) => {
        const targetIdx = tabs.indexOf(targetTab);
        if (targetIdx < 0) return;

        for (let i = 0; i < tabs.length; i++) {
          const tab = tabs[i];
          const panel = panels[i];
          const isSelected = i === targetIdx;
          tab.ariaSelected = String(isSelected);
          tab.toggleAttribute("focusgroupstart", isSelected);
          if (!Object.hasOwn(HTMLElement.prototype, "focusGroup")) {
            tab.tabIndex = isSelected ? 0 : -1;
          }
          if (panel) {
            if (isSelected) {
              panel.hidden = false;
              if (panelsWithoutControls.has(panel.id)) panel.tabIndex = 0;
              else panel.removeAttribute("tabindex");
            } else {
              panel.hidden = "until-found";
              panel.removeAttribute("tabindex");
            }
          }
        }

        if (scroll) {
          try {
            targetTab.scrollIntoView({ block: "nearest", inline: "nearest", container: "nearest" });
          } catch {
            targetTab.scrollIntoView({ block: "nearest", inline: "nearest" });
          }
        }

        requestAnimationFrame(() => redrawAllCharts());
      };

      for (const tab of tabs) {
        tab.addEventListener("click", () => selectTab(tab));
        tab.addEventListener("focus", () => selectTab(tab));
      }

      for (let i = 0; i < panels.length; i++) {
        panels[i].addEventListener("beforematch", () => {
          selectTab(tabs[i]);
        });
      }

      if (!Object.hasOwn(HTMLElement.prototype, "focusGroup")) {
        import("https://cdn.jsdelivr.net/npm/@microsoft/focusgroup-polyfill/+esm")
          .then(({ polyfill }) => polyfill())
          .catch(() => {
            // Offline fallback: lightweight roving tabindex + Arrow/Home/End navigation
            for (const tab of tabs) {
              tab.tabIndex = tab.ariaSelected === "true" ? 0 : -1;
            }
            tablist.addEventListener("keydown", (e) => {
              const cur = tabs.indexOf(document.activeElement);
              if (cur < 0) return;
              let next = cur;
              if (e.key === "ArrowRight") next = (cur + 1) % tabs.length;
              else if (e.key === "ArrowLeft") next = (cur - 1 + tabs.length) % tabs.length;
              else if (e.key === "Home") next = 0;
              else if (e.key === "End") next = tabs.length - 1;
              else return;
              e.preventDefault();
              tabs[next].focus();
            });
          });
      }

      if (!CSS.supports("animation-timeline", "scroll()")) {
        const first = tablist.firstElementChild;
        const last = tablist.lastElementChild;
        if (first && last) {
          const observer = new IntersectionObserver(
            (entries) => {
              for (const { target, intersectionRatio } of entries) {
                tablist.classList.toggle(
                  target === first ? "more-start" : "more-end",
                  intersectionRatio < 1
                );
              }
            },
            { root: tablist, threshold: 1, rootMargin: "1px" }
          );
          observer.observe(first);
          observer.observe(last);
        }
      }
    }

    function syncRangeFallbackProgress(slider) {
      if (!CSS.supports("accent-color", "auto")) {
        const min = Number(slider.min);
        const max = Number(slider.max);
        const pct = ((Number(slider.value) - min) / (max - min)) * 100;
        slider.style.setProperty("--progress", `${pct}%`);
      }
    }

    function bindEvents() {
      $("lang-toggle-btn").addEventListener("click", () => {
        applyLanguage(state.lang === "en" ? "zh-Hant" : "en");
      });

      $("theme-toggle-btn").addEventListener("click", applyThemeToggle);
      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", redrawAllCharts);
      window.addEventListener("storage", (e) => {
        if (e.key === "color-scheme") {
          const meta = document.querySelector('meta[name="color-scheme"]');
          if (meta) meta.content = e.newValue === "light" || e.newValue === "dark" ? e.newValue : "light dark";
          redrawAllCharts();
        } else if (e.key === STORAGE_LANG_KEY) {
          const nextLang = e.newValue === "en" ? "en" : "zh-Hant";
          if (nextLang !== state.lang) applyLanguage(nextLang, { persist: false });
        }
      });

      $("sync-noaa-btn").addEventListener("click", () => syncLiveNoaa(true));

      const toolsMenu = $("file-tools-menu");
      if (toolsMenu) {
        document.addEventListener("click", (e) => {
          if (toolsMenu.open && !toolsMenu.contains(e.target)) {
            toolsMenu.open = false;
          }
        });
      }

      $("local-file-input").addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        if (toolsMenu) toolsMenu.open = false;
        if (!file) return;
        try {
          const txt = await file.text();
          ingestRawText(txt, "imported", "offline", file.name);
        } catch (err) {
          $("sync-status-text").textContent = t("loadFailedMsg", { err: err.message });
        } finally {
          e.target.value = "";
        }
      });

      $("download-raw-btn").addEventListener("click", () => {
        if (toolsMenu) toolsMenu.open = false;
        if (state.rawText) downloadTextFile("co2_daily_mlo.txt", state.rawText);
      });

      $("export-png-btn").addEventListener("click", () => {
        const canvas = $("main-chart");
        const out = document.createElement("canvas");
        out.width = canvas.width;
        out.height = canvas.height;
        const octx = out.getContext("2d");
        octx.fillStyle = getThemeColors().bgMuted;
        octx.fillRect(0, 0, out.width, out.height);
        octx.drawImage(canvas, 0, 0);
        const a = document.createElement("a");
        a.href = out.toDataURL("image/png");
        a.download = `mauna_loa_co2_${state.rangePreset}.png`;
        a.click();
      });

      $("export-csv-btn").addEventListener("click", () => {
        const ds = getTableDataset();
        const csvLines = [
          ds.headers.join(","),
          ...ds.rows.map((r) => [r.key, ...r.cells].map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
        ];
        downloadTextFile(`mauna_loa_${state.tableView}.csv`, "\uFEFF" + csvLines.join("\n"), "text/csv;charset=utf-8");
      });

      document.querySelectorAll("[data-range]").forEach((btn) => {
        btn.addEventListener("click", () => applyRangePreset(btn.dataset.range));
      });

      $("reset-zoom-btn").addEventListener("click", () => applyRangePreset(state.rangePreset));

      const layerMap = {
        "toggle-daily": "daily",
        "toggle-weekly": "weekly",
        "toggle-monthly": "monthly",
        "toggle-deseas": "deseas",
        "toggle-forecast": "forecast"
      };
      for (const [id, key] of Object.entries(layerMap)) {
        $(id).addEventListener("change", (e) => {
          state.layers[key] = e.target.checked;
          drawMainChart();
        });
      }

      $("train-window-select").addEventListener("change", (e) => {
        state.forecastOpts.trainYears = e.target.value;
        recomputeForecast();
      });

      $("model-mode-select").addEventListener("change", (e) => {
        state.forecastOpts.mode = e.target.value;
        recomputeForecast();
      });

      $("horizon-select").addEventListener("change", (e) => {
        state.forecastOpts.horizonYears = Number(e.target.value);
        recomputeForecast();
        if (state.rangePreset.includes("forecast")) {
          applyRangePreset(state.rangePreset);
        }
      });

      const slider = $("accel-slider");
      syncRangeFallbackProgress(slider);
      slider.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        $("accel-output").textContent = `${val >= 0 ? "+" : ""}${val.toFixed(3)} ppm/yr²`;
        syncRangeFallbackProgress(slider);
        state.forecastOpts.customAccel = val;
        if (state.forecastOpts.mode !== "custom") {
          state.forecastOpts.mode = "custom";
          $("model-mode-select").value = "custom";
        }
        recomputeForecast();
      });

      $("target-year-select").addEventListener("change", updateTargetLookup);
      $("target-month-select").addEventListener("change", updateTargetLookup);

      document.querySelectorAll("[data-table-view]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.tableView = btn.dataset.tableView;
          document.querySelectorAll("[data-table-view]").forEach((b) => {
            b.classList.toggle("is-active", b === btn);
          });
          renderDataTable();
        });
      });

      $("table-filter-input").addEventListener("input", (e) => {
        state.tableFilter = e.target.value;
        renderDataTable();
      });

      // Main chart pointer pan, wheel zoom, hover tooltip, touch tap-to-inspect
      const mainCanvas = $("main-chart");
      let pointerActive = false;
      let dragging = false;
      let dragStartX = 0;
      let dragStartY = 0;
      let dragMin0 = 0;
      let dragMax0 = 0;

      mainCanvas.addEventListener("pointerdown", (e) => {
        if (!mainHitCache) return;
        pointerActive = true;
        dragging = false;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        dragMin0 = state.viewMinDec;
        dragMax0 = state.viewMaxDec;
      });

      mainCanvas.addEventListener("pointermove", (e) => {
        if (pointerActive && mainHitCache) {
          const dx = e.clientX - dragStartX;
          const dy = e.clientY - dragStartY;
          if (!dragging && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
            dragging = true;
            try { mainCanvas.setPointerCapture(e.pointerId); } catch {}
          }
          if (dragging) {
            const span = dragMax0 - dragMin0;
            const deltaDec = -(dx / mainHitCache.plotW) * span;
            state.viewMinDec = dragMin0 + deltaDec;
            state.viewMaxDec = dragMax0 + deltaDec;
            $("main-tooltip").hidden = true;
            drawMainChart();
            return;
          }
        }
        if (e.pointerType !== "touch") {
          handleMainHover(e.clientX, e.clientY);
        }
      });

      mainCanvas.addEventListener("pointerup", (e) => {
        if (pointerActive && !dragging) {
          const dx = Math.abs(e.clientX - dragStartX);
          const dy = Math.abs(e.clientY - dragStartY);
          if (dx <= 6 && dy <= 6) {
            handleMainHover(e.clientX, e.clientY);
          }
        }
        pointerActive = false;
        dragging = false;
        if (mainCanvas.hasPointerCapture(e.pointerId)) mainCanvas.releasePointerCapture(e.pointerId);
      });

      mainCanvas.addEventListener("pointercancel", () => {
        pointerActive = false;
        dragging = false;
      });

      mainCanvas.addEventListener("pointerleave", (e) => {
        pointerActive = false;
        dragging = false;
        if (e.pointerType !== "touch") {
          $("main-tooltip").hidden = true;
          drawMainChart(null);
        }
      });

      mainCanvas.addEventListener("dblclick", () => applyRangePreset(state.rangePreset));

      mainCanvas.addEventListener(
        "wheel",
        (e) => {
          if (!mainHitCache) return;
          e.preventDefault();
          const rect = mainCanvas.getBoundingClientRect();
          const px = e.clientX - rect.left;
          const anchor = mainHitCache.pxToX(px);
          const factor = e.deltaY > 0 ? 1.15 : 0.87;
          const curSpan = state.viewMaxDec - state.viewMinDec;
          const newSpan = Math.max(0.05, Math.min(95, curSpan * factor));
          const ratio = (anchor - state.viewMinDec) / curSpan;
          state.viewMinDec = anchor - ratio * newSpan;
          state.viewMaxDec = state.viewMinDec + newSpan;
          drawMainChart(px);
        },
        { passive: false }
      );

      // Seasonal chart hover/tap tooltip
      const seasCanvas = $("seasonal-chart");
      const showSeasonalAt = (clientX) => {
        const rect = seasCanvas.getBoundingClientRect();
        const px = clientX - rect.left;
        const padLeft = seasCanvas._seasGeom?.padLeft ?? 54;
        const padRight = seasCanvas._seasGeom?.padRight ?? 20;
        const plotW = Math.max(40, rect.width - padLeft - padRight);
        const mIdx = Math.round(((px - padLeft) / plotW) * 11);
        if (mIdx >= 0 && mIdx < 12 && state.seasonalProfiles) {
          drawSeasonalChart(mIdx);
          const tip = $("seasonal-tooltip");
          const p = state.seasonalProfiles;
          tip.innerHTML = t("tipSeasonal", {
            month: getMonthName(mIdx + 1),
            l1: getSeasonalLabel(p.early),
            v1: `${p.early.values[mIdx] >= 0 ? "+" : ""}${p.early.values[mIdx].toFixed(2)}`,
            l2: getSeasonalLabel(p.mid),
            v2: `${p.mid.values[mIdx] >= 0 ? "+" : ""}${p.mid.values[mIdx].toFixed(2)}`,
            l3: getSeasonalLabel(p.recent),
            v3: `${p.recent.values[mIdx] >= 0 ? "+" : ""}${p.recent.values[mIdx].toFixed(2)}`
          });
          tip.hidden = false;
          tip.style.left = `${Math.min(Math.max(8, rect.width - 235), Math.max(8, px + 10))}px`;
          tip.style.top = "36px";
        }
      };
      seasCanvas.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "touch") showSeasonalAt(e.clientX);
      });
      seasCanvas.addEventListener("click", (e) => showSeasonalAt(e.clientX));
      seasCanvas.addEventListener("pointerleave", (e) => {
        if (e.pointerType !== "touch") {
          $("seasonal-tooltip").hidden = true;
          drawSeasonalChart(null);
        }
      });

      // Growth chart hover/tap tooltip
      const growthCanvas = $("growth-chart");
      const showGrowthAt = (clientX) => {
        const combined = growthCanvas._growthCombined;
        const geom = growthCanvas._growthGeom;
        if (!combined || !geom) return;
        const rect = growthCanvas.getBoundingClientRect();
        const px = clientX - rect.left;
        const idx = Math.floor(((px - geom.pad.left) / geom.plotW) * combined.length);
        if (idx >= 0 && idx < combined.length) {
          drawGrowthChart(idx);
          const item = combined[idx];
          const tip = $("growth-tooltip");
          tip.innerHTML = t("tipGrowth", {
            y: item.y,
            tag: item.isForecast ? t("tipGrowthFc") : t("tipGrowthObs"),
            val: `${item.growth >= 0 ? "+" : ""}${item.growth.toFixed(2)}`
          });
          tip.hidden = false;
          tip.style.left = `${Math.min(Math.max(8, rect.width - 215), Math.max(8, px + 10))}px`;
          tip.style.top = "30px";
        }
      };
      growthCanvas.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "touch") showGrowthAt(e.clientX);
      });
      growthCanvas.addEventListener("click", (e) => showGrowthAt(e.clientX));
      growthCanvas.addEventListener("pointerleave", (e) => {
        if (e.pointerType !== "touch") {
          $("growth-tooltip").hidden = true;
          drawGrowthChart(null);
        }
      });

      const ro = new ResizeObserver(() => redrawAllCharts());
      ro.observe($("main-chart-stage"));
      ro.observe($("seasonal-chart-stage"));
      ro.observe($("growth-chart-stage"));
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", boot);
    } else {
      boot();
    }
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      I18N,
      parseNoaaDailyTxt,
      computeWeeklySeries,
      computeNoaaMonthlyAndSeasonal,
      buildForecastAndBacktest,
      fitPolyHarmonic
    };
  }
})(typeof window !== "undefined" ? window : globalThis);

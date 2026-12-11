# Mauna Loa 大氣 CO₂ 觀測視覺化與未來濃度推估（純前端離線版）

本專案完全使用純 **HTML / CSS / JavaScript** 撰寫（無任何 Python、無建置工具、無第三方 CDN 套件），直接解析 NOAA Global Monitoring Laboratory 的每日二氧化碳觀測檔 [`co2_daily_mlo.txt`](https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_daily_mlo.txt)，並依照 [`mlo.html`](https://gml.noaa.gov/ccgg/trends/mlo.html) 與 [`weekly.html`](https://gml.noaa.gov/ccgg/trends/weekly.html) 的官方統計準則進行視覺化與未來濃度推估。

## 功能特色

1. **雙重模式（離線開箱即用 + 線上即時同步）**：
   - 內建未經格式轉換的 NOAA 原始每日資料快照（`co2_daily_snapshot.js` 與 `co2_daily_mlo.txt`），即使斷網或直接雙擊 `index.html`（`file://`）也能立即完整運作。
   - 連網狀態下點擊「**同步 NOAA 最新線上資料**」可直接透過 CORS 向 `gml.noaa.gov` 抓取最新每日數據並快取於瀏覽器 `localStorage`。
   - 支援手動匯入本機 `.txt` 檔案，並可匯出原始 `.txt`、明細表 `.csv` 與高解析圖表 `.png`。
2. **嚴謹遵循 NOAA `mlo.html` 平均與去季節化方法**：
   - **週平均 (Weekly)**：依週日至週六 (Sunday–Saturday UTC) 計算有效日測均值。
   - **中心化月平均 (Monthly Mean)**：先擬合全期 3 次多項式 + 4 階諧波參考曲線，將當月觀測日校正至月中時間點 `y + (m - 0.5)/12`，消除缺測日分布不均造成的斜率偏差。
   - **缺測月份藍點內插**：針對缺測整月（如 `1975-12`），依相鄰月份之去季節殘差線性內插並於圖表上以藍色標記。
   - **7 年滑動平均去季節化 (Deseasonalized)**：以目標月份為中心取 7 年（84 個月）滑動平均季節循環，前後 3.5 年依 `mlo.html` 規則取首 7 年／末 7 年視窗。
3. **純瀏覽器端未來 CO₂ 推估與回測**：
   - 支援 **歷史趨勢加速 (Quadratic + 4 階諧波)**、**固定目前年增率 (Linear + 4 階諧波)** 與 **自訂年增率加速度情境 (滑桿模擬減碳／排放加速)**。
   - 自動進行 **36 個月樣本外回測**（顯示 `RMSE`、`MAE`、`R²`），並估計突破 **435 / 450 / 475 / 500 ppm** 的年份與 **95% 預測區間**。
4. **雙語介面、深淺色主題與行動端響應式設計**：
   - 支援 **繁體中文 / English** 一鍵切換（並自動記憶於 `localStorage`，亦可透過 `?lang=en` 指定語言）。
   - 支援跟隨系統深淺色與手動切換、互動式滾輪縮放與拖曳平移、高 DPI Canvas 繪圖，以及手機版 2×2 指標列、觸控友善點擊/滑動與窄螢幕自動卡片化資料表。

## 檔案結構

```text
.
├── index.html               # 主應用程式頁面
├── styles.css               # 響應式版面與深淺色主題樣式
├── app.js                   # NOAA 解析、7年去季節化、OLS 推估與 Canvas 圖表引擎
├── co2_daily_snapshot.js    # NOAA co2_daily_mlo.txt 原始純文字離線快照
├── co2_daily_mlo.txt        # 原始 NOAA 每日資料備份
├── manifest.webmanifest     # PWA 離線應用程式清單
├── sw.js                    # Service Worker（GitHub Pages 離線快取）
├── .nojekyll                # 告知 GitHub Pages 直接提供靜態檔案
└── README.md                # 本說明文件
```

## 本機離線使用方式

- **方式一（最簡單）**：直接用滑鼠雙擊 `index.html`，於任何現代瀏覽器（Chrome、Edge、Firefox、Safari）開啟即可完整使用。
- **方式二（本機靜態伺服器）**：若想測試 Service Worker 離線快取，可在專案資料夾開啟任何靜態伺服器（如 `npx serve .`）。

## 上傳至 GitHub 並啟用 GitHub Pages

1. 在 GitHub 建立一個新的 Repository（例如 `mauna-loa-co2`）。
2. 將本資料夾所有檔案推送至該 Repository：
   ```bash
   git init
   git add .
   git commit -m "Add offline NOAA Mauna Loa CO2 visualizer and forecaster"
   git branch -M main
   git remote add origin https://github.com/<你的帳號>/<你的Repository名稱>.git
   git push -u origin main
   ```
3. 前往 GitHub Repository 頁面的 **Settings → Pages**：
   - **Source** 選擇 `Deploy from a branch`
   - **Branch** 選擇 `main` 與 `/ (root)`，點擊 **Save**。
4. 約 1–2 分鐘後即可透過 `https://<你的帳號>.github.io/<你的Repository名稱>/` 線上瀏覽，並自動享有離線 PWA 快取與 NOAA 線上同步功能。

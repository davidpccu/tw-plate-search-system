# 台灣車牌選號監控系統

針對監理服務網「選號及轉帳作業」的候選車牌監控儀表板。此專案目前提供合規的模擬資料流、篩選 UI、收藏、統計與技術藍圖，方便後續接上正式授權的查詢流程。

## 監控目標

- 官方頁面：https://www.mvdis.gov.tw/m3-emv-plate/webpickno/queryPickNo
- 車種：汽車 / 自小客車
- 能源別：非電能
- 車牌樣式：新式車牌（`ABC-1234`）
- 監理轄區：臺北區監理所 + 臺中區監理所

> 注意：監理服務網查詢頁包含 Session 與驗證碼，選號/轉帳流程也涉及正式身分驗證與繳費。本專案不自動破解驗證碼、不繞過官方限制；正式串接時應採用人工驗證、低頻輪詢、快取與明確授權流程。

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run the development server:
   ```bash
   npm run dev
   ```
3. Open the app at `http://localhost:3000`.

## Scripts

- `npm run dev`：啟動 Express + Vite 開發伺服器。
- `npm run lint`：執行 TypeScript 型別檢查。
- `npm run build`：建置前端與 Node server bundle。
- `npm run start`：執行 production build 後的 server。

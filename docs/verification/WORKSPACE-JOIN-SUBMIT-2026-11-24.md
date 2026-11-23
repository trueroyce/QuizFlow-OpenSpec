# 工作台組別加入資訊與同瀏覽器提交｜2026-11-24

## 實際診斷

目前服務日誌5:13:23 AM出現Unhandled rejection TypeError: crypto.randomUUID is not a function，submit在fetch前失敗。舊程式在try/finally外產ID，因此未發送POST且按鈕停留sending。此為實際日誌，不能只歸因同瀏覽器cookie。先前e8ca188／PR #7雖已完成，尚未載入目前服務；本次明確整合到新分支。

## 修改

- 教師工作台活動卡新增JoinInfoPanel，按需讀owner保護資訊，密碼預設遮蔽，可複製、開各組入口與QR；不需先進活動。原活動頁重複區已移除。
- localhost入口依classroom UUID與組別建立唯一主機，換輪沿用根班級ID，避免不同活動相同第1組也互蓋cookie；同瀏覽器教師/A/B隔離。LAN仍用原可達IP，從LAN網址測多組請分裝置或瀏覽器設定檔。
- 整合getRandomValues UUID v4與try/finally，保留未知重試與成功首答鎖定。沒有使用Math.random。舊連結仍可用，建議從工作台重新開新入口。

## 驗證

- 針對性DOM／API共14/14通過。
- 最終完整回歸131/131通過，0失敗、0取消、0跳過，約58.6秒；原始紀錄workspace-join-tests.txt。
- tsc --noEmit與vite build通過。新Change strict及文件檢查的實際輸出於交付前核對。
- 真實瀏覽器：獨立5174/3001/55433及合成資料；同一in-app browser教師、A、B三分頁，教師仍在工作台時能展開加入資訊。A先交Q1、B後交Q1，各自顯示1/6與答案鎖定；教師管理頁顯示2筆有效提交、A/B原文與先後序，無需刷新教師登入。畫面另存本機「同瀏覽器雙組提交_合成驗證_2026-11-24.jpg」。測試環境已正常停止，未對原活動提交或結束。
- 此為合成產品E2E，不冒稱真手機或Google讀寫驗收。

## 交付界線

分支feat/workspace-join-submit-fix接續PR #10，已先pull遠端main並確認無更上游更新；保留前段修正，不覆寫未合併工作。依使用者要求先commit/push，再以原資料與LAN重啟。既有未送草稿需先複製後刷新舊頁。實際重啟核對於完成後補記。

### 實際交付

- 程式提交b69a78c已push，PR #11已Ready，base為PR #10分支以保留清楚diff；未merge或關閉任何PR。
- 正常停止舊服務，原資料已停機備份到本機私有.local-backups（未上傳），再將執行目錄切到feat/workspace-join-submit-fix。沿用QF_DATA_DIR=/Users/huangming-yi/.quizflow-local/1e0ae7a5d25d、Google設定與LAN192.168.0.89:5173，沒有migration。
- pnpm dev顯示environment ready；/api/health=ok/database ready、LAN /api/session HTTP200；實際Vite /client-uuid.ts確認getRandomValues、/activity-list.tsx確認JoinInfoPanel均已載入。
- 11張資料表與config.json／teacher-password.txt的更新前後簽章相同（排除session存取時間）；未代送原活動答案、未變更活動階段、未動Google來源與輸出。
- 工作目錄乾淨。舊卡住分頁需先複製未送草稿，再重新整理或從工作台開新組別入口；不會自動補送未知答案。

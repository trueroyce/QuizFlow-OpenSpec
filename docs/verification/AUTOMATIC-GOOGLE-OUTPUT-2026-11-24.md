# 自動建立Google完成版與輸出位置｜2026-11-24

使用者回饋找不到完成版，期待結束後自動產生。唯讀檢查發現最近結束活動為本機來源、沒有google_sources；近期兩個原生Google活動分別WAITING／ACTIVE，所選資料夾不同於使用者截圖的11/7驗收資料夾。未更動真活動階段、提交答案或Google檔案。

先pull main（Already up to date），接續PR #15。原生Google速度模式end、正確性publish先提交權威活動交易，再由伺服器自動嘗試GoogleService.export。未公布不產生；雲端失敗不回滾活動結束。沿用operation key、advisory lock、RAW文字與讀回校驗，回覆未知不盲目重複副本。沒有新增DB欄、憑證、權限、資料夾或常駐worker。服務若在交易後中斷，結果區可手動重試／查證。

Google DTO加folderUrl與凍結檔名，僅verified提供試算表連結。結果區前方顯示完成版及指定資料夾，仍可重試與查證；本機來源明示xlsx下載，不會自行出現在Drive，改用原生來源需下一活動選取。舊Drive檔不自動更名、歷史活動不批次重新匯出。

完整145/145回歸通過（約57秒），0失敗／取消／跳過；Google相關32/32通過。測試以實際隔離PostgreSQL+模擬Google，含原生end自動產生、重送不重複、403仍保留ENDED、correctness end不建、publish才建、回覆丟失查證、儲存資料夾／具名成品入口／local-only說明。TypeScript/Vite build、OpenSpec strict、文件22/22通過。最後僅移動輸出UI至結果前方，重新build確認。未宣稱真Google自動匯出或手機驗收。

原始證據automatic-google-output-full-tests.txt。部署須沿用原資料／Google／LAN、備份後重啟並核對，完成後補記。

部署完成：功能commit c755716已push，Ready PR https://github.com/trueroyce/QuizFlow-OpenSpec/pull/16 。原服務正常停止、離線完整備份後切至feat/automatic-google-output，以原QF_DATA_DIR、192.168.0.89:5173加入入口重啟。重啟前後11張表與本機設定／憑證檔簽章一致（排除sessions.last_seen及既有顯示override欄），health ok/database ready、LAN session HTTP200。未結束真ACTIVE活動，亦未替本機來源擅自建立雲端檔。

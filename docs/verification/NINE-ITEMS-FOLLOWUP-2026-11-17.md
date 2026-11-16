# 九項續測與代理斷線修正｜2026-11-17

固定產品 commit：b1f3536b32a8466d955fe9f67eeaaa94a35ef741。分支 work/annie-nine-items，前次交付49f6461；沿用OpenSpec build-quizflow-v1，本次是B03傳輸風險驗證及錯誤處理修正，沒有改變九項需求。

## 實跑與發現

新增tests/lan-proxy.test.ts並納入pnpm test。以IPv4／IPv6兩個loopback位址在相同臨時port測真正HTTP及Upgrade傳輸；測試直接注入合成Config，沒有放寬loadConfig的私網限制，也沒有開啟LAN、改防火牆或使用公開通道。

測試範圍：預設不開代理；POST路徑／query／Unicode內文／Cookie／精確Origin與回應Set-Cookie保留、上游Host重寫；原loopback仍可連；上游截斷後客戶端正確中止；Upgrade雙向傳輸及同封包附帶資料；有開啟中的連線仍能關閉及重新綁定；上游停機503及重啟恢復。

發現並重現：上游先送200標頭與部分內容後斷線，原代理未關閉客戶端，測試等1秒仍懸掛。修正後回應abort/error會銷毀下游；下游關閉會釋放上游請求；Upgrade上游關閉也會釋放下游。沒有將不完整回應改報成功，沿用前端UNKNOWN／先查伺服器狀態的復原流程。

第一次合成Upgrade對端未處理half-close，導致停機測試逾時；補上對端end處理後，才進行截斷回應案例。這是測試器修正，與上述真實產品懸掛問題分開記錄。

## 結果

- pnpm test：88 tests，88 pass，0 fail，0 cancelled，0 skipped；包含父案例，不是88項課程驗收。原81項及新增7項全部通過。完整輸出見nine-items-20261117-followup-tests.txt。
- pnpm build：TypeScript及兩個正式HTML入口建置成功，退出0。
- pnpm openspec validate build-quizflow-v1 --strict --no-interactive：通過。
- python3 tools/validate_documents.py：22/22，僅文件驗證。

## 仍需實機或其他成員

1. B03實體手機：同可信Wi-Fi，暫停行動數據；主機持有人確認暫時LAN入口後，由手機掃QR、測錯／正組密碼、送出及刷新。同機loopback不取代實體掃碼與Wi-Fi可達性。
2. B04教室：目標投影設備及後排辨識度，包含未公布不顯示、手動揭曉、新輪清除舊結果；本次沒有目標設備，保持NOT_RUN。
3. Windows本輪、真實Google本輪及新同學兩Repo共同測資／獨立V&V未執行；不代簽，不把11/7真實Google證據改標新版。

手機配合步驟已在對話中提出，尚未收到準備與暫時區網入口的確認前，不自行開LAN。測試使用合成答案，證據不含密碼、token、真學生資料或未去敏逐字對話。沒有merge、部署、Sync／Archive或課程提交。

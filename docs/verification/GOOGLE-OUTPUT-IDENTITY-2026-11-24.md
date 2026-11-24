# Google完成版活動辨識｜2026-11-24

使用者要求指定輸出資料夾內的Google Sheet可識別活動來源。先pull main（Already up to date），接續PR #13分支實作。

新版完成版檔名：QuizFlow 活動名稱｜活動碼｜第N輪｜答案完成版｜UTC時間。新增最後一頁「QuizFlow 活動資訊」，含名稱、班級加入碼、輪次／ID、作答模式、組數、啟用題數、凍結UTC產生時間。原分頁位置與內容保留，只在既有完成版答案目標填入winner。活動名稱與答案全部stringValue，不執行公式。

識別資訊存於operation frozen JSON，不新增DB欄或更改權限。identity-v1 operation key讓已有舊成品的活動下次匯出產生新版，舊雲端成品保留；之後重複匯出／未知回覆重查沿用新版。新資訊頁與答案都讀回比對，資訊遭竄改不宣告成功；新增頁的Google預設格式不計入資訊比對，原學習單各頁格式校驗不變。原來源上限仍20頁、完成版可多1頁；同名資訊頁自動加序號。

驗證：完整143/143回歸通過（約56.4秒）；後續預設格式正規化調整，Google相關31/31重新通過、TypeScript/Vite build與OpenSpec strict通過。文件檢查22/22通過。測試含實際獨立PostgreSQL與模擬Google transport，覆蓋來源不改、回覆丟失不重寫、無答案亦有資訊、舊journal、新／舊成品保留、下一輪仍使用原班級活動碼、metadata竄改、名稱以=開頭、同名頁與20頁邊界。未操作真Google試算表或真活動答案，不能冒稱真雲端驗收。

證據：google-output-identity-full-tests.txt與google-output-identity-google-tests.txt。服務更新將保留原活動、答案、Google設定及LAN，完成後補記。SpecKit由整合者另行同步。

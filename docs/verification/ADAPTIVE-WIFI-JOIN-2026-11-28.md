# 換Wi-Fi自動更新加入網址｜2026-11-28

使用者反覆換同一新Wi-Fi後QR失效。程式固定使用啟動時QF_LAN_HOST／QF_JOIN_BASE_URL，建立另一活動不會改它；這是已核對的機制，不宣稱所有過去手機錯誤只有同一原因。

新增QF_LAN_AUTO=1與「啟動手機連線.command」。預設不啟用。已選實體私人IPv4介面改址時，僅換LAN proxy，bind成功才更新同一config的Origin與joinBaseUrl；斷線／歧義／bind失敗撤銷QR並稍後重試，本機Web/API/DB不重啟。排除VPN／虛擬／公開位址，不綁0.0.0.0。

JoinCard每3秒重新讀取網址，依活動ID隔離資料，忽略舊回覆；投影現有輪詢亦取得新URL。新IP會改變瀏覽器origin，手機仍需重掃新QR／必要時重輸組密碼，舊截圖不能自動變更。詳docs/WIFI-JOIN.md。

驗證：完整149/149通過，約58.3秒；後補真PostgreSQL＋API網路變更測試後，相關12/12通過（兩活動QR改為新host且活動碼不變、新LAN Origin可加入、舊Origin403）。啟動器5/5、TypeScript/Vite build、OpenSpec strict、文件22/22、shell語法通過。第一次完整測試命令漏載指定Node而因系統Node CPU架構失敗，已改用固定runtime後重跑；第一次啟動器測試因環境禁止listen，於允許本機測試的環境重跑通過，不當成程式缺陷。

測試採合成介面列舉、隔離PostgreSQL及loopback proxy，未實際切換使用者Wi-Fi，未代送真活動答案。原完整／相關／啟動器輸出見adaptive-wifi-*-tests.txt。

以原部署feat/automatic-google-output為起點，已檢視遠端main 940aafa的其他組員原表寫回增量；本次獨立分支保留現有未合併功能，不合併或改寫其他工作。原服務更新需先離線備份、沿用原資料／Google，啟用手機模式後核對資料與QR。

正式啟用：功能commit 0757ee4已push，Ready PR #21。正常停止原服務並做離線完整備份後，以原QF_DATA_DIR和QF_LAN_AUTO=1啟動，未指定QF_LAN_HOST或QF_JOIN_BASE_URL。啟動時自動辨識目前實體區網位址192.168.28.187並綁定；舊192.168.0.89自測逾時後已按服務實際公布位址重驗，新入口/api/session HTTP200，localhost health ok/database ready，投影DTO已回傳新QR。這是啟動偵測的實際證據，並未因此冒稱真人手機已驗收整個切網路流程。

原11張資料表及config／教師憑證檔的重啟前後簽章一致（排除sessions.last_seen及既有顯示override欄）；未提交真答案或改活動階段。下一次雙擊「啟動手機連線.command」可沿用本模式；目前服務已保持啟用。

# 原生Google題文與閱覽後開賽｜2026-11-23

## 需求與實作

使用者要求Google Drive題組也能顯示題文，閱讀／核對題目後直接開始，並明確要求先pull、完成commit/push再重啟。先fetch並以ff-only同步至main e40d139；保留來源資料及授權。

- QF-B01／FR-M02-01：Google快照既有parser已解析各part.prompt，移除UI checkbox及preview與server settings／snapshot的Excel-only限制；預設關閉，手動保存後學生才取得題文，缺文字仍退回題號。
- QF-B09：依round與來源的穩定題目ID序列初始化草稿，避免Excel→Google或Google→Google重匯後殘留未存模式／題文；同來源輪詢保留草稿。
- FR-M05-02：開賽區位於完整映射預覽、儲存校正／確認映射之後。保留原disabled門檻，顯示未確認、未存設定／映射、離線與忙碌原因。
- 新OpenSpec Change google-prompts-review-flow記錄使用者本次對舊Excel-only規則的擴充；SpecKit待整合者同步，沒有修改另一Repo。

## 實際驗證

- 修改前針對原生Google題文開啟的測試重現422 != 200（/private/tmp/qf-native-prompts-before.txt）。
- 修改後完整回歸：111/111，0失敗、0取消、0跳過；其中新增React DOM準備頁測試6/6（含父測試計數）。
- DOM涵蓋Google小題預覽／保存、同來源輪詢保持草稿、同名稱新來源清除舊草稿、儲存失敗解除busy且保留草稿、缺題文fallback、核對在開賽之前、阻擋原因與點擊行為。
- 真PostgreSQL＋模擬Google測試涵蓋原生題文預設隱藏→開啟→關閉→再次開啟、各小題對應、學生DTO無plan/target/未公布結果，以及開賽後改設定409。既有Google輸出、保護原件、正確性判定、跨輪、競態與權限回歸均通過。
- build：tsc --noEmit && vite build通過；git diff --check通過。
- OpenSpec strict：build-quizflow-v1與google-prompts-review-flow均通過。
- 文件驗證：python3 tools/validate_documents.py --change build-quizflow-v1為22/22通過；新增第二Change後需指定change，首次未指定而中止不列為通過。
- 測試使用獨立臨時資料與合成Google；不是實體手機或真Google人工驗收。未寫真實Google、未新增授權、未替使用者開賽。

## 服務交付

此提交在獨立副本完成；依使用者指示於commit/push後才更新執行目錄並以原QF_DATA_DIR、原連接埠及目前LAN位址重啟。實際啟動結果於下一筆交付紀錄補上。

### 實際重啟結果

- 產品提交91eb82d已push，PR #9為Ready for review，未merge。之後才正常停止原OpenSpec程序。
- 執行目錄切到feat/google-prompts-review-flow，依frozen lockfile同步依賴，原QF_DATA_DIR=/Users/huangming-yi/.quizflow-local/1e0ae7a5d25d不變；Web5173、API3000與LAN192.168.0.126:5173沿用，Google設定及加密金鑰不變。
- pnpm dev成功顯示environment ready。本機網頁HTTP200、LAN /api/session HTTP200；實際Vite回應確認新版sourceVersion、Google Sheets題文與ReviewAndStart均載入。
- 工作目錄乾淨；未重新匯入真實來源、未修改活動階段或代為送答案／開賽。已有來源的教師只需重新整理，開啟題文並手動儲存；已開賽輪仍依原規則鎖定設定。
- 本紀錄提交只更新文件，產品程式仍為91eb82d測試版本；不用再次重啟。

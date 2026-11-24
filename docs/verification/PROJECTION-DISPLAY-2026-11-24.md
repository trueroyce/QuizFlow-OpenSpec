# 投影題目、提交提示與答案控制｜2026-11-24

## 改動與操作

「模式與題文」控制學生作答頁；新增「投影內容控制」控制全班投影。教師可選全部題或單題，勾選題文、已提交組別與學生原始答案後按「儲存投影設定」，一秒輪詢自動同步。三開關預設關閉，答案須先啟用提交提示；下一輪重設。提交成功只是收件，不代表答對或最後勝出。

依使用者本次明確要求，OpenSpec擴充舊投影保密政策，允許教師明確選擇在ACTIVE呈現組別提交與原始答案；此選項不自動正式公布、判分或改順位。SpecKit／共通文件的同步由整合者核對，未宣稱兩版已一致。

答案關閉時投影API不傳row.answers或winner.answer，公布後手動結果也遵守開關；學生snapshot仍不取得他組資料。公開query不能自己開答案，設定需teacher owner與Origin驗證，焦點題需本輪有效題目。displayKey使關閉／換題後延遲舊結果失效；離線暫停舊內容。

## 實際驗證

- 首輪針對性15/15通過；完整14檔回歸139/139、0失敗／取消／跳過，約58.4秒。
- 最後補強RevealTicket攜帶displayKey以維持有效請求的錯誤回報，相關15/15與tsc/Vite build重新通過。
- 測試涵蓋預設不傳資料、owner／member／Origin／payload檢查、學生題文獨立、焦點題、提交提示不附答案、明確原始答案、未公布仍拒絕results、公布後隱藏答案、關閉撤回、新輪重設、延遲結果失效、HTML作純文字。
- 實際同一in-app browser兩分頁，使用5174/3001/55433隔離合成活動：教師選第1題＋題文＋提交提示儲存，投影出現題文及A/B兩組已提交但答案隱藏；教師另開答案後投影自動出現兩組原文。已保存本機兩張合成畫面「投影題目與提交提示_合成驗證_2026-11-24.jpg」「投影顯示學生答案_合成驗證_2026-11-24.jpg」，未操作真實活動。
- 合成測試服務已正常停止；未新增Google授權或寫Google。原始完整紀錄projection-display-tests.txt。

## 發布範圍

分支feat/projection-questions-submissions接續未合併PR #11；已先pull main確認無新變更，不丟棄前段修正。007只新增projection_options欄。依使用者慣例先commit/push，停機備份原資料，再以原QF_DATA_DIR與當下LAN重啟，完成後補記簽章與健康檢查。現有活動不會被代為啟用公開答案，請教師自行勾選儲存。

### 實際交付

- 程式提交ead0ecf已push，PR #12為Ready，base為PR #11分支；未merge其他PR。OpenSpec strict與文件22/22均通過。
- 正常停止舊服務並完整備份原資料至本機私有.local-backups（未上傳）；執行目錄切至feat/projection-questions-submissions，沿用QF_DATA_DIR=/Users/huangming-yi/.quizflow-local/1e0ae7a5d25d、原Google設定與LAN192.168.0.89:5173。007已套用，pnpm dev正常啟動。
- 更新前後11張資料表與config.json／teacher-password.txt簽章相同（排除新增projection_options／deleted_at欄及session存取時間），既有活動、答案、密碼、來源、Google資料保留。
- /api/health為ok/database ready，LAN /api/session HTTP200，實際Vite projection-display.tsx確認ProjectionLive與projection-settings均已載入；工作目錄乾淨。
- 沒有替真活動開啟公開選項、送答案、改活動階段或操作Google。教師需重新整理活動頁與投影頁，在投影內容控制選取並儲存；備課新輪預設不公開。

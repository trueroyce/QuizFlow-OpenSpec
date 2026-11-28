# QuizFlow OpenSpec 組協作規則

1. 先讀 `common/BASELINE.md`、`common/CURRENT-FRD.md`、`common/ACCEPTANCE.md`、`common/DECISIONS.md` 及 `common/OPEN-GAPS.md`，再讀 `prompts/STARTER-PROMPT.md`。需求 v1.3，47 FR、DEC-001～010 與共同 P1 不可單組改寫。
2. 第一輪若 `build-quizflow-v1` 仍活動中就沿用，不重建重複Change；完成驗收後才Sync／Archive。已歸檔的Change只供追溯，後續新功能建立新的Change，不重新實作舊任務。工具版本與真實命令需記錄，聊天命令不是 shell。
3. 本輪為規格交接。只有收到明確實作指示才開始產品程式；本文不另授權部署、發信、分享權限或課程提交。
4. 原學習單只在教師明確選擇原生Google寫回時更新已確認的勝出格；快照不修改。動態映射，禁止固定答案格。伺服器決定身分、活動階段、順位，提交／加入／結束共用權威交易順序。學生在 WAITING／ACTIVE 不得取得他組資訊。
5. 共同限制狀態以 `common/SHARED-LIMITS.md` 與核定證據為準；目前仍是提案，不冒稱已核准。共通規則改動要同步兩 Repo 與追溯。
6. 所有產品狀態依實際證據更新，未跑保持 NOT_RUN。`tools/validate_documents.py --initial` 只用於版本manifest所指的未實作交接快照；不能要求已完成的工作回復未完成。
7. 不提交密碼、token、私鑰、真實學生資料或未去敏逐字對話。測試用合成資料。
8. 保留無關使用者修改；每次變更記 FR／QF、測試、限制與下一步，文件檢查不能冒充工具或產品驗收。

9. 先做1.5 Sheets文件準備；3.6真實spike需明確實作與當次必要授權，P1 URL UI不提前變P0。匯入及另存副本不寫原件；教師明確確認後可寫回原表，snapshot不可寫答案，RAW/stringValue與先查後重試；GS-F08待完整產品，詳common/SHEETS-FEASIBILITY.md。

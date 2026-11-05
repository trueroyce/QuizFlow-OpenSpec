# 實際證據的填寫規則

目前test-results.csv有93項**NOT_RUN**規劃列，沒有產品通過證據。請勿整批改PASS。

每次執行填：baseline版本、repo/commit、含時區時間、執行人、機器／瀏覽器／套件版本、fixture hash、實際操作、expected、actual、PASS/FAIL/BLOCKED/NOT_RUN、可存取證據連結及issue。

- 自動化：保存命令、退出碼、測試報告與同一commit，失敗修復後重跑受影響案例。
- 競態：保存seed、barrier順序、獨立connection證據、commit結果與去敏DB查詢。
- Workbook：原檔hash、mapping版本、預期target、完成版及語意diff、人工開啟檢查。
- UI／Demo：teacher+A/B contexts、手機及錯誤狀態截圖、影片實際時長及連結。
- 公開前：去除真密碼、session、key、學生個資與未授權來源內容；用合成資料。
- QF-DEL03是雙實作共同交付中Spec Kit的Diagram First檢查，由對應小組提供證據，不能讓OpenSpec包冒稱其已通過。

文件靜態檢查放docs/verification/VALIDATION.md；它不替代任何產品測試列。

GS-F01～08為新增工程驗證，原85項QF列保留。原生Sheets證據需含三ID（或受控去敏連結）、canonical fingerprint類型、mapping version、權限角色、讀回diff及人工覆核者。來源唯讀READ_ONLY_REVIEWED另記來源索引，不能當產品PASS。GS-F08必須完整產品，固定winner spike不算E2E；實作、copy、write、OAuth本輪皆未做。

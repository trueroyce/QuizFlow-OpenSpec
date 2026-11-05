# 文件靜態檢查報告

日期：2026-11-04。範圍僅限本包的規格／追溯／連結／狀態完整性，不是產品驗收。

## 已實際檢查

- 共同來源47個v1.3 FR，與capability需求標題、traceability.csv逐一集合及數量對照。
- proposal的8個capability與8個spec目錄一一對應；共48個requirement blocks，其中47個既有FR，1個既定P1 URL補充（不重編FR）。
- 56個Scenario均有WHEN及THEN；每個requirement至少一個scenario；Purpose長度與requirement描述長度作靜態檢查。
- 47列trace有存在的spec路徑、對應QF案例和tasks ID。
- 85個不同的產品／交付驗收ID均保留NOT_RUN；沒有捏造PASS或實作commit。
- 33個實作待辦均未勾選，沒有把文件生成當成完成實作。
- CURRENT-FRD包含§15及§16；DEC-001～010保持完整，來源檔hash與manifest一致。
- Markdown相對連結及使用中的QF ID查找；檢查總數及最後結果見document-validation.json。

最初檢查發現本報告尚未建立造成的相對連結缺失；建立後重跑。跨包審查另發現登入限流草案不一致，已與Spec Kit統一為每（活動碼、組別、來源）rolling60秒10次失敗、觸發後60秒退避，仍明示待實際團隊核定。另補齊join/end同Activity鎖、鎖外hash及兩種權威先後驗收，避免結束後新建成員身份。最終機器可讀結果見 [document-validation.json](document-validation.json)。文件內容另外檢視了P0結果/P1動畫分離、整題winner、同組唯一、全域counter洩漏、原件保留、時區未決及未授權行動不自動執行。

## 明確未執行

OpenSpec官方CLI驗證、任何套件安裝、應用程式建置或單元／整合／端對端測試、真DB競態、瀏覽器操作、官方範本匯入或xlsx保真測試、助教確認、GitHub建立／push／tag、影片與表單提交。

此靜態檢查不是OpenSpec CLI的替代，也不證明需求實作正確。實作團隊需使用鎖定版本跑README建議CLI命令，並逐項填真正測試證據。

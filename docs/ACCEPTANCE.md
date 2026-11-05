# QuizFlow｜共同驗收計畫

**狀態：測試規劃，全部產品測試未執行。** 本包只完成文件，無app、DB、真實瀏覽器測試或模板保真通過證據。

## 執行契約

- 規格使用v1.3（含§15–16）及共同限制核定版本；不得混入歷史FR同名編號。
- 使用同一組fixtures與相同業務初始條件在兩套系統重跑；不同技術／API路徑允許，結果不可分叉。
- 身分：teacher owner、另一活動teacher、A1、A2、B1、未登入訪客；每個獨立browser context，不能共用cookie假裝多人。
- 至少官方單題6題/6格、官方題組4題/6格、未知移位變體、合併／多工作表／公式／毀損／注入fixtures。
- 基本案例先在API/單元層驗證，再用真UI做完整流程；安全測試直接繞過UI。
- 自動化證據與人工工作簿／手機／Demo驗證都要有；只有AI說「看起來對」不算通過。
- PASS須附commit、環境、步驟與實際結果；FAIL有issue；BLOCKED寫原因；尚無實作一律NOT_RUN。

## 共同62項與本組加深案例

47條FR逐條案例及15項補充／交付檢查，唯一正文在 [common/ACCEPTANCE.md](../common/ACCEPTANCE.md)，不在本檔重抄。FR → 故事／決策 → capability → QF → task詳 [追溯說明](TRACEABILITY.md) 與 [CSV](traceability.csv)。

本組保留QF-H01～20與QF-P1-URL01～03，原85筆驗收規劃保留；另加GS-F01～08共93筆本次未實作快照案例，不刪邊界、權限或競態測試。

## 加深測試與證據

[HIGH-RISK-TESTS](HIGH-RISK-TESTS.md)將競態、權限、格位與失敗情境轉成可重現操作。QF-P1-URL01～03見sheets-link-import spec。所有測試逐筆填[evidence/test-results.csv](evidence/test-results.csv)，不要將整批狀態預設通過。

## 封版門檻

- 全部P0與安全／一致性案例有實際證據且無阻擋錯誤。
- 已選P1兩組同一範圍且各有證據；未完成須誠實標示及共同變更紀錄。
- EXT-01/02不是測試能自行解決的政策問題，須課程答覆；未知不可宣稱全數符合。
- QF-S10待共同數值核定，QF-DEL05待課程時區／提交入口；不以文件存在替代。

## Sheets工程附錄

依[共同附錄](../common/SHEETS-FEASIBILITY.md)執行GS-F01～08，所有初始狀態NOT_RUN。1.5是文件準備，3.6受授權後做GS-F01～07早期spike；5.1／7.4整合完成版及P1 URL，8.1才用完整產品做GS-F08。EXT-01／02不得由技術成功自行關閉。

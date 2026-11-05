# 來源、權威順序與工具格式

核對日期：2026-11-04。來源快照與hash見 [manifest](../baseline/manifest.json)。本包版本是候選文件版本，沒有正式Git tag。

## 產品與課堂來源

1. 使用者提供的《2026軟體工程期末專題：Vibe Coding課堂搶答系統》5頁PDF。課堂強制規範優先於已確認DEC，再優先於工程提案。此包依已完成的PDF審查及共同FRD轉寫，不另聲稱重新跑程式或開啟範本。
2. [CURRENT-FRD v1.3](https://app.notion.com/p/40ea2834bd4e81968379c0557d6b47c5)：唯一現行需求來源，含本次補完§15–16；本包有完整快照。
3. [需求審查與驗收](https://app.notion.com/p/40ea2834bd4e81778566e2ec4a4600fb)：以最新47 FR逐條QF表及QF-S/QF-DEL為現行oracle；來源內早期「待核准」文字屬歷史，不能重開已確認DEC。
4. [決策與變更紀錄](https://app.notion.com/p/40ea2834bd4e8199aeb4cba5df81c1f3)：DEC-001～010保留。設計OS-D編號不是新增使用者核准。
5. [OPEN-GAPS](https://app.notion.com/p/40ea2834bd4e8189ad22dcf213c38ed4)：EXT-01/02/03、ENG及交付項仍以實際證據關閉。
6. 官方兩Sheets範本連結在 [FIXTURES](../quality/FIXTURES.md)，目前本包沒有範本解析／回填實測。

## OpenSpec官方主要文件

- [官方Repository](https://github.com/Fission-AI/OpenSpec)。
- [Concepts](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md)：change目錄集中proposal/design/tasks及capability delta specs；完成後再歸檔同步主規格。
- [spec-driven schema](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/schema.yaml)：本包採ADDED Requirements、SHALL/MUST及四層Scenario；每個capability有Purpose，避免空模板。
- [CLI reference](https://github.com/Fission-AI/OpenSpec/blob/main/docs/cli.md)：README提供status和strict validation建議命令，**本次未安裝／執行CLI**。

本包是對產品的原創需求／設計，不是複製官方範例。工具可能演進；實作起點需固定已驗證版本再記錄輸出，不推測最新版本已安裝。

## 技術設計主要來源

- [PostgreSQL explicit locking](https://www.postgresql.org/docs/current/explicit-locking.html)：row lock作為交易設計依據；不代表本產品已通過競態測試。
- [Fastify validation/serialization](https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/)：輸入／輸出schema與可信定義；授權仍由本產品自行實作與測試。
- [ExcelJS官方專案](https://github.com/exceljs/exceljs)：工作簿adapter候選，格式保真性須用本專案fixture實測，不由引用套件保證。

## 不可混淆的完成狀態

已做：閱讀共同需求、形成這份規劃、文件靜態檢查（以報告實際結果為準）。

未做：產品開發、依賴安裝、OpenSpec CLI驗證、真DB/瀏覽器/工作簿測試、助教回覆、正式 Git tag、影片、表單提交。

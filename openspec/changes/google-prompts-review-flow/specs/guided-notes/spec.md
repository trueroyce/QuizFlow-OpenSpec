## ADDED Requirements

### Requirement: QF-B01-GOOGLE 原生題文與來源草稿同步
系統 SHALL 對原生Google Sheets與Excel來源使用相同的各小題題文開關；本次OpenSpec明確要求取代舊QF-B01的Excel-only限制，保留FR-M02-01與QF-B09。

#### Scenario: 原生Google題組可顯示且不洩漏映射
- **GIVEN** 教師匯入可解析題目欄的Google題組
- **WHEN** 教師預覽並手動儲存題文開關
- **THEN** 開啟才向學生回傳對應part.prompt，關閉不回題文，學生不取得plan、target或未公布他組答案；缺題文退回題號，開賽後禁止更改。

#### Scenario: 新來源不殘留舊草稿
- **GIVEN** 模式或題文有尚未儲存的修改
- **WHEN** 成功匯入新來源
- **THEN** 依新來源的已存狀態初始化草稿，正常輪詢同一來源則保留草稿；儲存失敗仍保留草稿且可再操作。

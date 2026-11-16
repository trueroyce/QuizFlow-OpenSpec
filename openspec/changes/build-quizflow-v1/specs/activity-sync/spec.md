# 活動同步

## Purpose

在教師與多個學生裝置之間同步活動階段及有權讀取的組別狀態，清楚處理離線未知、成功回覆遺失和重連，避免把本地動畫或快取誤當伺服器已接受。

## ADDED Requirements

### Requirement: FR-M04-01 教師與學生端都能取得一致 WAITING／ACTIVE／ENDE

系統 SHALL 滿足 v1.3／FR-M04-01（P0）：教師與學生端都能取得一致 WAITING／ACTIVE／ENDED。

驗收：QF-M04-01。來源：PDF 狀態同步；US-016/017。

#### Scenario: QF-M04-01 現行需求驗收
- **GIVEN** 教師與A/B學生已連到同一活動
- **WHEN** 教師依序開始、結束並讓客戶端同步
- **THEN** 各端最終顯示相同WAITING/ACTIVE/ENDED，不能出現可倒退或未授權階段轉換

### Requirement: FR-M04-02 同組某成員成功提交後，其他裝置取得該組已提交狀態，不顯示他組資訊

系統 SHALL 滿足 v1.3／FR-M04-02（P0）：同組某成員成功提交後，其他裝置取得該組已提交狀態，不顯示他組資訊。

驗收：QF-M04-02。來源：DEC-006、同組同步設計；US-005/016。

#### Scenario: QF-M04-02 現行需求驗收
- **GIVEN** A1/A2同組，B1不同組並觀察同步回應
- **WHEN** A1有效答q1
- **THEN** A2取得本組已提交及原答案，B1回應不包含A答案/進度/排名或可推知更新的全域counter

### Requirement: FR-M04-03 離線時顯示「連線中斷／狀態未知」

系統 SHALL 滿足 v1.3／FR-M04-03（P0）：離線時顯示「連線中斷／狀態未知」；未經伺服器確認不得宣稱已提交。

驗收：QF-M04-03。來源：斷線回饋設計；US-008/018。

#### Scenario: QF-M04-03 現行需求驗收
- **GIVEN** 學生準備送出且畫面可能持有ACTIVE快取
- **WHEN** 送出前斷線或送出後丟失回覆
- **THEN** 顯示離線/狀態未知，不憑本地動畫、loading完成或逾時宣告提交成功

### Requirement: FR-M04-04 重新連線先同步伺服器狀態與本組答案

系統 SHALL 滿足 v1.3／FR-M04-04（P0）：重新連線先同步伺服器狀態與本組答案；若送出回覆遺失，先查是否已被接受，再決定處理。

驗收：QF-M04-04。來源：重連一致性設計；US-008/016。

#### Scenario: QF-M04-04 現行需求驗收
- **GIVEN** 伺服器已接受A/q1但回應被攔截
- **WHEN** A恢復連線先讀本組snapshot再嘗試處理重送
- **THEN** 查到原提交則顯示已提交；只有一筆紀錄，原答案與rank不變，不把超時當作未接受

### Requirement: FR-M04-05 結束後即使舊頁面顯示 ACTIVE，後端也必須拒絕提交。

系統 SHALL 滿足 v1.3／FR-M04-05（P0）：結束後即使舊頁面顯示 ACTIVE，後端也必須拒絕提交。

驗收：QF-M04-05。來源：PDF 結束、後端權威；US-017。

#### Scenario: QF-M04-05 現行需求驗收
- **GIVEN** 伺服器已ENDED而學生舊頁面仍顯示ACTIVE
- **WHEN** 舊頁面或離線queue直接送出新答案
- **THEN** 後端拒絕ACTIVITY_ENDED，不新增答案、rank或有效事件；UI更新結束狀態


### Requirement: QF-B08 同班多輪次
系統 SHALL 依common/NINE-ITEMS-2026-11-16.md實作本項，保留既有FR身份；本增量對相衝突舊敘述優先，非重編FR。

#### Scenario: QF-B08 角色與邊界驗證
- **GIVEN** 上一輪已公布、教師備課及舊頁重送
- **WHEN** 教師或學生透過對應API／UI操作
- **THEN** 根組別／碼／session不變，released開始才切學生，舊輪409且歷史來源／結果／匯出不變。

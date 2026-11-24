## ADDED Requirements

### Requirement: QF-B04-PROJECTION 公開顯示與學生保密分離
系統 SHALL 只依教師已儲存的投影選項回傳安全DTO，保留FR-M06-04學生端不取得他組資訊。

#### Scenario: 預設與公佈
- **GIVEN** 教師未啟用投影選項
- **WHEN** 任何觀眾查詢投影或加上偽造query
- **THEN** 不回題文、提交或答案；未公布仍拒絕results=true。明確啟用只影響投影，學生snapshot仍只有本組。

#### Scenario: 關閉或換輪
- **GIVEN** 答案已開啟或有已公布結果請求尚未回來
- **WHEN** 教師關閉答案、切換題目／輪次或投影離線
- **THEN** 失效舊結果與延遲回應；新輪預設不公開，畫面不殘留前輪答案。缺題文回退題號，文字不執行HTML。

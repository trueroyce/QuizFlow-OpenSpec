## ADDED Requirements

### Requirement: FR-M06-LOCAL 多分頁提交與未知復原
系統 SHALL 支援同一本機瀏覽器中教師、不同活動與不同組的入口隔離，保留FR-M04-03／04冪等與首答鎖定。

#### Scenario: 本機A與B隔離
- **GIVEN** 教師由工作台開啟兩組學生入口
- **WHEN** 同一瀏覽器各組登入並作答
- **THEN** 活動與組別使用不同host-only cookie範圍，兩組答案可保存並由教師取得，不因別組登入而覆蓋工作階段；LAN連結不改成localhost。

#### Scenario: 不具備randomUUID
- **GIVEN** HTTP瀏覽器沒有crypto.randomUUID但有getRandomValues
- **WHEN** 學生提交或識別碼產生遇到例外
- **THEN** 以getRandomValues產UUID v4，不使用Math.random，所有例外都解除送出狀態；UNKNOWN重試保留key，成功後鎖定server答案。

## ADDED Requirements

### Requirement: FR-M05-WORKSPACE-JOIN 工作台分發加入資訊
系統 SHALL 在教師工作台各活動卡片內提供組別加入資訊與QR，保留FR-M05-01與owner隔離。

#### Scenario: 不進活動就分發
- **GIVEN** 已登入教師的工作台活動列表
- **WHEN** 教師展開某活動的組別加入資訊
- **THEN** 在工作台取得該班活動碼、預設遮蔽的組別密碼、學生入口及QR，網址不跳進活動管理頁；非owner與學生不得取得密碼，回收區不提供加入。

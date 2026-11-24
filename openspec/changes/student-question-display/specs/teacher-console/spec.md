## ADDED Requirements

### Requirement: QF-B01-DISPLAY 題文顯示與業務鎖分離
系統 SHALL 提供owner限定的學生題文顯示控制，不解除模式或答案鎖。

#### Scenario: 已開賽補開題文
- **GIVEN** 既有活動已開賽且題文未開啟
- **WHEN** 教師儲存學生頁題文顯示
- **THEN** 只改顯示override，學生看到題文，已提交答案與順位不變；變更mode或偽造其他欄位仍拒絕，學生不可操作。

### Requirement: QF-B04-COLUMNS 全題多欄投影
系統 SHALL 在全題投影以多欄呈現，保留單題與手機可讀性。

#### Scenario: 螢幕寬度變化
- **GIVEN** 投影選全部題目
- **WHEN** 寬螢幕、中等螢幕或手機顯示
- **THEN** 分別三欄、兩欄、一欄；題文完整保留，提交提示緊湊，單題仍為寬版。

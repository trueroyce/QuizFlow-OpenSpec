## ADDED Requirements

### Requirement: QF-B01-STUDENT 學生活動頁題文預設可見
系統 SHALL 依本次使用者要求讓Excel與原生Google匯入後預設顯示題文，保留FR-M06-02與各part對應。

#### Scenario: 有題文或缺題文
- **GIVEN** 學習單包含單題或題組
- **WHEN** 學生查看作答或結果頁
- **THEN** 開啟時顯示對應原文，缺文顯示參考學習單提示；關閉時不回prompt，仍不回映射或他組答案。

# v1.3 需求與決策追溯

[traceability.csv](traceability.csv) 是唯一維護的47條FR矩陣，GitHub可直接檢視CSV。每列保留來源／User Story、capability、QF與補充案例、task、oracle及產品狀態；不要另寫第二張不同版本的表。完整需求與共同驗收仍以common/為準。

`change`與`capability`是穩定定位欄位。`initial_spec_file`保留最初規格位置供追溯，不要求Archive後舊目錄仍存在。檢查器先找已Sync的主規格，否則找該Change的活動／歸檔規格；task定位到原Change，不把舊task誤指新Change。

## 共同補充不另改 FR 編號

- QF-S01～S10：v1.3 §15邊界，見[ACCEPTANCE](ACCEPTANCE.md)。
- QF-DEL01～05：兩Repo、SDD、圖、Demo、提交期限，見[DELIVERY-PLAN](DELIVERY-PLAN.md)。
- QF-H01～H20：本包將高風險案例具體化，非新的已核准業務決策。
- OS-P1-URL／QF-P1-URL01～03：共同P1 URL匯入，task 7.4；不是額外第48條FR。

## 決策追溯

| 決策 | 能力／主要驗證 |
|---|---|
| DEC-001 | teacher-console／student-experience；QF-M05-01、QF-M06-05、QF-H20 |
| DEC-002 | answer-racing；QF-M03-01、QF-M06-02 |
| DEC-003 | answer-racing；QF-M03-04、QF-M03-06、QF-H01 |
| DEC-004 | answer-racing／results-reporting；QF-M03-05、QF-M07-01 |
| DEC-005 | answer-racing；QF-M03-02、QF-M03-03、QF-S01／03 |
| DEC-006 | activity-identity／activity-sync；QF-M01-03、QF-M06-01、QF-H01 |
| DEC-007 | activity-identity；QF-M01-02、QF-M01-04、QF-H07 |
| DEC-008 | activity-identity／teacher-console；QF-M01-01、QF-M05-01 |
| DEC-009 | guided-notes；QF-M02-05／06／07、QF-H10～13 |
| DEC-010 | guided-notes／results-reporting；QF-M02-09、QF-M07-04、QF-H14 |

## ADDED Requirements

### Requirement: FR-M05-TRASH 可復原活動刪除
系統 SHALL 提供教師活動回收區，不實體清除活動資料；保留FR-M05-01與FR-M05-05的owner隔離。

#### Scenario: 刪除與復原
- **GIVEN** 教師自己的活動不在進行中且無待查Google操作
- **WHEN** 教師確認刪除或在回收區復原
- **THEN** 全輪次一起隱藏或恢復，原組別密碼、提交、來源與Google檔案保留；跨owner、學生與錯誤Origin不可操作。

#### Scenario: 回收區不再可使用
- **GIVEN** 活動已移至回收區
- **WHEN** 教師、學生、投影或Google輸出路由存取
- **THEN** 拒絕使用與加入，復原後原session和來源可續作，進行中或Google未知操作不得刪除。

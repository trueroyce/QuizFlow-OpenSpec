## Why

使用者2026-11-24要求活動列表可刪除、Google輸出選取從可辨識主資料夾開始、映射錯誤可自動修復。舊介面列出所有層級資料夾；含111／222等舊答案的格位被排除，教師只看到警告與空白格位，無法續作。

## What Changes

- 活動可經確認移至回收區、再復原；保留全輪次、提交與Google檔案。進行中／Google結果未知時禁止刪除，回收區的活動不允許加入、使用、投影或匯出。
- Google Picker從root主層開始，以中文標題明示Google雲端而非Mac本機，另提供「我的雲端硬碟」主連結；Excel下載位置依瀏覽器設定，不假裝Google Picker可選本機磁碟。
- 自動修復只產生答案格建議，需核對後確認。普通舊答案可明確勾選後在完成副本覆寫；原件／快照不清空，公式、題文及不明位置不可自動覆寫。
- 修正長題文擠壓工作表／格位欄，提供就地錯誤和排除題目的續作指引。
- 新增006非破壞遷移，只加可為空的deleted_at與索引，不刪資料、不增加Google授權。

## Capabilities

### New Capabilities

### Modified Capabilities
- `teacher-console`: 活動回收區與教師專有刪除／復原，FR-M05-01、FR-M05-05。
- `guided-notes`: FR-M02-03～07的映射修復、FR-M07-04完成副本保護與Google輸出定位。

## Impact

包含server路由／授權與根活動鎖、Google服務入口、來源解析／驗證、教師活動列表與映射元件、Google Picker視圖、API及DOM回歸。僅修改OpenSpec，SpecKit同步待整合者核對。

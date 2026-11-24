## Why

使用者2026-11-24要求投影顯示題目、各組搶答提交成功，並提供顯示學生答案的選項。舊投影只有入場、活動階段與公布後手動結果；「模式與題文」僅控制學生作答頁，造成題文設定已開卻在投影看不到。

## What Changes

- 教師活動頁新增投影內容控制：題文、全部／單題、提交成功提示、學生原始答案分開設定，需手動儲存，可在搶答中調整。
- 新投影API只依教師明確儲存的選項傳回公開資料；預設題文、提交提示、答案均未開啟。答案需先啟用提交提示，關閉時API完全不傳答案。
- 依使用者本次要求擴充舊QF-B04投影保密範圍：教師可明確選擇在ACTIVE顯示提交組別及原始作答。這不等於正式判定／公布；學生作答API仍不取得他組答案。
- 已公布結果也遵守投影答案開關，延遲結果依displayKey失效；下一輪重設公開選項、離線暫停舊內容。
- 新增007非破壞遷移，只加projection_options，原資料及Google設定保留。只改OpenSpec，共同規則／SpecKit同步由整合者核對。

## Capabilities

### New Capabilities

### Modified Capabilities
- `teacher-console`: FR-M05-01／05、QF-B04教師可控公開顯示。
- `student-client`: FR-M06-04學生保密邊界及QF-B04投影題文、提示與原始答案。

## Impact

更新教師snapshot、projection-settings與projection DTO、投影UI／結果失效gate、007 migration及API／DOM回歸。沒有自動判分、沒有修改搶答順位或公開未判定勝出。

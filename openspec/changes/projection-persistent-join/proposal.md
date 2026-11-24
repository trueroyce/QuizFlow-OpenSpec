## Why
使用者要求活動已開始、投影顯示題目時，仍要有QR、加入連結與活動碼，方便晚到成員加入（FR-M01-07、FR-M05-01／QF-B04）。原畫面僅WAITING呈現QR。

## What Changes
等待與進行中的投影上方固定顯示QR、班級活動碼及可開啟的加入連結；不壓縮原三欄題目寬度。手機窄畫面改上下排列，不固定佔住畫面。未設LAN保留活動碼及原因，不產生假的QR。ENDED不再顯示加入入口，保持禁止新增成員。

## Capabilities
### Modified Capabilities
- `teacher-console`: 投影加入入口持續顯示。

## Impact
僅OpenSpec前端與測試，沿用既有projection DTO，不新增權限、密碼揭露、API或資料庫變更。SpecKit由整合者同步。

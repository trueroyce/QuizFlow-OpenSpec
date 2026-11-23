## Why

教師從原生Google Sheets匯入的題組已經解析出題文，卻因舊版只支援Excel的政策被禁止顯示；換來源時也可能殘留未儲存草稿，造成答案格已確認卻無法開始。開賽按鈕在預覽上方，閱讀完要回頭找。

## What Changes

- 依使用者2026-11-23本次要求，OpenSpec的QF-B01擴充為原生Google與Excel均可選擇顯示已解析的各小題題文；預設關閉、手動儲存、開賽後鎖定仍保留。
- 新來源清除上一份來源的模式／題文草稿，同一份來源的輪詢保留未存修改。
- 核對答案格之後才呈現開賽區，列出未儲存、未確認、離線或忙碌的阻擋原因。
- 原活動／資料庫／Google授權保留，無資料遷移、無新增Google權限、無真實Google寫入。
- 本次使用者要求取代本Repo先前「不延伸原生Sheets題文」限制；SpecKit同步由整合者處理，本輪不修改另一Repo、不宣稱雙版已一致。

## Capabilities

### New Capabilities

### Modified Capabilities
- `guided-notes`: QF-B01原生題文開關與QF-B09來源草稿重置。
- `teacher-console`: FR-M05-02題目核對後開始活動與阻擋原因。

## Impact

更新server snapshot／settings、教師模式與題文、開賽區位置、合成Google API與React DOM回歸。既有排名、Google完成副本保護與提交規則不變。

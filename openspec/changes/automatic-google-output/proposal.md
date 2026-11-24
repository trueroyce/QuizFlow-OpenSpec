## Why
使用者找不到Google完成版，誤以為結束即會建立。原本需另按匯出；結果頁又未提供持久輸出資料夾入口，使用者回到舊驗收資料夾。最近結束活動實際為本機來源，亦需明確區分。

## What Changes
原生Google活動於搶快模式結束後、正確性模式正式公布後，自動嘗試建立並驗證完成版。結果區顯示儲存資料夾、完成版直連及可識別檔名，失敗保留重試／查證；本機來源說明只提供xlsx，不會自行出現在雲端。

## Capabilities
### Modified Capabilities
- `result-export`: FR-M07-04、DEC-010及GS副本查證的自動觸發與可尋找性。

## Impact
OpenSpec server結束／公布完成後串接現有GoogleService，無新增憑證、權限、DB schema或worker，不改來源、資料夾、答案或活動階段。SpecKit由整合者同步。

# 測試資料契約

**本機 .xlsx fixture 已匯出、解析與實測；原生 Sheets 仍未完成。** 2026-11-05既有連線曾唯讀兩份官方樣本metadata及限定範圍的值，這不證明產品OAuth、完整merge、copy/write或E2E可用。 下表列出目前及後續測試資產。來源連結來自課堂資料，能否當下讀取及轉檔由授權測試者驗證，不宣稱已完成。

| Fixture ID | 來源／準備 | 必須保存的oracle |
|---|---|---|
| F-SINGLE | [官方單題Google Sheets](https://docs.google.com/spreadsheets/d/12uh5xhIx2wXFMy42KU8lN7rLFQ8GDugt9zfAFEvu-1E/edit?usp=sharing) | 6題／6格，逐題來源表／答案格；檔案hash、取得時間 |
| F-GROUPED | [官方題組＋單題](https://docs.google.com/spreadsheets/d/1PXXwWiBKJNpPkLRoJLMzZWsAh4Jzn2bThHTeRAiq3Hg/edit?usp=sharing) | 4題／6格，前兩題各2小題；一題一順位 |
| F-SHIFT | QA由單題改版，移列移欄改sheet名稱 | 獨立人工expected mapping，不使用解析器輸出當自身oracle |
| F-UNSEEN | 非開發者提供受支援標記的新題數／版面 | 題號語意、題數、小題、答案格，不預先寫進程式 |
| F-MERGE | 合併答案格、重疊候選與非主格座標 | canonical anchor、merge範圍及衝突清單 |
| F-MULTISHEET | 多sheet同顯示題號、非答案內容 | 需人工選定歧義、穩定ID、不默認第一張 |
| F-FIDELITY | 值、公式、基本style、merge、尺寸、列印設定 | 原件hash、允許改動target集合、必要格式快照 |
| F-TEXT | 公式起首、HTML、逗號引號、多行、Unicode | rawText與安全輸出表示，不執行公式／HTML |
| F-ERRORS | 受控毀損、加密、不支援、超限輸入 | 明確錯誤類型；不應形成mapping或副作用 |
| F-RACE | 合成活動／組別／題號seed | 種子、barrier schedule、有效提交不變量；不預設固定勝組 |

每份fixture附README：來源及授權、製作步驟、hash、可用版本、預期題數/答案格、必要版面功能、負責人與來源是否可公開。真正學生個資或密碼不放公開repo。測試輸出保存在獨立evidence目錄，不覆寫fixture原件。

**支援格式契約草案**：文字／數值／既有公式（不作答案目標）、基本字型填色邊框對齊、number format、合併格、列寬行高、工作表名稱與必要列印設定。巨集、加密、特殊圖表或未驗證外部物件不保證保真，必須預覽明示或拒絕。正式清單以兩範本與變體spike結果更新，不能為縮短開發而不告知使用者。

## 原生Sheets前置fixture與oracle

[共同工程附錄](../common/SHEETS-FEASIBILITY.md)定義GS-F01～08。原生來源保存canonical結構指紋，.xlsx才用檔案hash；原件、來源snapshot及completed副本分開記錄。原生 GS-F01～08 仍 NOT_RUN；本機 xlsx 子集見 PRODUCT-LOCAL。

官方單題6/6；題組4/6。題組G5/G6/G8/G9是小題標記不能覆寫；H5/H6、H8/H9及G11/G13只是當前候選oracle，須實際讀完整merge並人工核對。這些座標不得寫死解析器。移列／移欄／改tab、多tab同題號變體由獨立人工oracle判定。

用受控合成winner做3.6可行性spike，可驗GS-F01～07，不算GS-F08。來源／快照變動、撤銷及故障注入僅在專用可復原測試副本與受控帳號，不修改官方原表。先核對目的資料夾繼承權限；新增授權另行確認，沒有授權就記阻擋。

## 本機已保存 fixture

2026-11-06 以既有 Google Drive 唯讀連線匯出老師提供的單題／題組為 tests/fixtures/official-single.xlsx、official-grouped.xlsx，沒有修改原表。用於課程專案測試，沒有額外擴大分享權限。來源 ID 與版本 hash 見 tests/fixtures/README.md。移位及未知7題為 tests/product.test.ts 合成變體，其 expected I8／H11 獨立明列，尚非外部 QA 盲測。

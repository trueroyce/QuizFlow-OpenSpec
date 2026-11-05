# 測試資料契約

**此包尚未下載／解析／產生或實測工作簿fixture。** 下表是實作後應建立的資產清單。來源連結來自課堂資料，能否當下讀取及轉檔由授權測試者驗證，不宣稱已完成。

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

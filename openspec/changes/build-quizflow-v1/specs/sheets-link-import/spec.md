# Google Sheets URL 匯入（共同 P1）

## Purpose

提供教師直接用受支援 Google Sheets 網址取得來源快照的共同延伸目標，沿用同一套動態解析、映射確認與原件保護，不以網址抓取成功冒充已滿足課程對線上寫回的認定。

## ADDED Requirements

### Requirement: OS-P1-URL 受授權的 Sheets 來源快照

系統 SHALL 在共同 P1 啟用時接受受支援 Google Sheets URL，僅在資料確實可讀時取得來源快照並進入同一映射流程；無效、未授權或失敗不得宣稱匯入成功。此為v1.3 §1、§5的共同P1目標，不重編47條FR。

#### Scenario: QF-P1-URL01 可讀表格
- **GIVEN** 教師提供受支援且可讀的Google Sheets URL
- **WHEN** 系統取得來源
- **THEN** 保存來源與取得時間、確認題號和映射；ACTIVE後來源改動不改本活動快照。

#### Scenario: QF-P1-URL02 無權限或服務失敗
- **GIVEN** 私有表格未授權，或來源回覆403、404、429、逾時
- **WHEN** 教師嘗試匯入
- **THEN** 顯示對應可理解錯誤，沒有假題目／空表成功，不擅自公開或擴大權限。

#### Scenario: QF-P1-URL03 非允許網址
- **GIVEN** 使用者輸入非Sheets網址、file網址、私網位置或轉址逃逸
- **WHEN** 系統驗證來源
- **THEN** 拒絕而不存取任意伺服器或本機資源。


工程驗證順序：先做1.5文件準備與3.6原生spike，再於7.4整合共同P1 URL UI。以下是既有來源／映射／原件保護需求的工程驗證補充，不新增FR或改P1分級。細節與證據契約見common/SHEETS-FEASIBILITY.md。

#### Scenario: GS-F01 真實來源與完整快照
- **GIVEN** 受控測試身分已獲必要當次授權並選定官方樣本
- **WHEN** 讀取來源並完整copy成snapshot
- **THEN** 核對全部tabs、來源可讀／copy／目的可寫與snapshot新ID，保存時間及結構指紋，不以助理讀取結果替代

#### Scenario: GS-F02 動態答案映射
- **GIVEN** 單題6/6、題組4/6及未見移位多tab變體
- **WHEN** 動態解析並讓教師確認合法候選
- **THEN** 與人工oracle及merge anchor一致，歧義／重疊拒絕；題組G5/G6/G8/G9小題標記不得覆寫，不硬編碼座標

#### Scenario: GS-F03 凍結來源與獨立完成版
- **GIVEN** 同一來源snapshot與mapping版本已凍結且有winner fixture
- **WHEN** 從snapshot建立completed副本並寫答案
- **THEN** 三ID分離、禁止寫original與snapshot，只寫同一勝出submission答案到合法主格，無提交不動

#### Scenario: GS-F04 原生工作簿保真
- **GIVEN** 完成版包含全部來源tabs及必要格式
- **WHEN** 讀回並人工在Google Sheets開啟比較
- **THEN** 非目標值與公式、merge、尺寸及必要格式保持，限制明示或阻擋，不以摘要表代替

#### Scenario: GS-F05 原文字串寫入
- **GIVEN** 合成答案含公式樣貌、前導零、Unicode與換行
- **WHEN** 以stringValue或RAW及最小field mask寫入合法目標
- **THEN** 讀回值與型別仍為原文字串，無公式或日期轉換且未清除格式

#### Scenario: GS-F06 權限及服務失敗
- **GIVEN** 不可讀／copy／寫入、授權撤銷、429或逾時
- **WHEN** 進行受控來源與輸出操作
- **THEN** 明確拒絕或標未知，無空表成功、原件誤寫、公開或擴權

#### Scenario: GS-F07 凍結與不確定重試
- **GIVEN** 原件或snapshot變動、mapping stale，或copy/write成功但回覆遺失
- **WHEN** 程式核對指紋與操作紀錄
- **THEN** 原件變動不影響快照；snapshot變動停止；逾時先查再重試，unknown不當verified，不重複成功輸出

#### Scenario: GS-F08 真實產品端到端
- **GIVEN** 完整產品已整合教師與至少兩組學生的正式流程
- **WHEN** 真正匯入、校正、作答、結束並取得原生完成版
- **THEN** 以活動最終winner安全回填並讀回，不以3.6固定fixture或手工寫入代替E2E證據；外部認定仍另查

#### Scenario: GS-F09 現行線上交付限制
- **GIVEN** 課程要求從原生Google Sheets匯入並回填到線上Google Sheets
- **WHEN** 教師走原生Picker與公布後的答案完成版流程
- **THEN** .xlsx不得作為課程驗收替代；本版只回填原生線上完成副本，保留來源原件及快照不變；助教是否接受完成副本代替原檔回填另行確認

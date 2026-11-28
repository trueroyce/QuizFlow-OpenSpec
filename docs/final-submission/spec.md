# QuizFlow OpenSpec需求規格

**對照版本：** [08e0b9d](https://github.com/trueroyce/QuizFlow-OpenSpec/tree/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098)。下列條款整理現行行為，FR原始編號與逐案判準以[正式capability規格](https://github.com/trueroyce/QuizFlow-OpenSpec/tree/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/openspec/changes/build-quizflow-v1/specs)及[追溯表](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/docs/traceability.csv)為準。

## 核心要求與可重現案例

### 教師建立活動與學生分組加入

系統應區分教師、學生與未登入訪客。教師可建立活動與組別；學生以活動碼、組別與組別密碼加入，同一組允許獨立裝置登入。錯誤的組別密碼不得加入；其他活動教師及學生不得執行該活動的教師操作。

**案例：** 教師建立A、B兩組，A1與A2都用A組資訊登入，B1用B組資訊登入。使用B組名稱與A組密碼時應拒絕；A1、A2的送出結果屬同一組。

### 動態匯入與確認答案格

系統應從來源內容辨識題號、小題及對應答案格，題數需與支援格式的Guided Notes一致。不硬編固定座標；可預覽、校正及確認映射。歧義、非答案欄、公式格或沒有可用映射時不得直接以猜測位置開賽。合併格寫入錨點。已有內容需依畫面明確選擇允許以本輪答案取代映射時已確認的既有內容。開賽後凍結本輪來源與映射。

**案例：** 以未修改的單題與題組範本、改表名與移列的版本匯入。未手動校正時，預覽先顯示新的題數與目標格；若不足，再用校正而不是宣稱自動辨識已通過。

### 開賽、提交與同步

教師確認映射後才能開始，全題同時開放。每組每題只接受首筆**有效提交**；空白或不完整題組不占首答。題組各小題須在同次提交填齊。有效提交由伺服器排序，其他組可取得後續順位。結束後停止接受新答案；重送或回覆不明時查證原提交，不重複記錄。

**案例：** A1先送有效答案，A2對同題後送，B1再送。A組原答不可被A2覆蓋；B組仍列入。A1、A2顯示同組狀態，B1賽中不得取得A組內容，教師可看兩組進度。重新整理應恢復已確認狀態。

### 結束、公布及輸出

速度模式選最早的有效提交，題組整份採該組答案。正確性模式由教師依各小題判定；較早提交尚未判定時，不可直接採較晚者勝出。正式公布後鎖定結算，方可讓學生取得結果及相關匯出。不存在勝出答案的目標格保留原值。CSV包含有效提交的原順位與判定資訊，不等同只寫勝出答案的學習單。

**案例：** 題組兩小題中，A較早提交且第一小題正確、第二小題錯誤；B較晚且第二小題正確。兩個小題分別由A、B勝出。尚未公布時匯出應阻擋；公布後摘要、CSV及完成版採用相同結果。

### 線上Google Sheets輸出目的地

課程驗收需直接讀寫線上Google Sheets，不能以.xlsx代替。**OpenSpec實作**：由教師選線上原表與可新增檔案的輸出資料夾；系統凍結來源快照，結算時由教師確認寫回匯入時的原Google試算表。原表須可編輯且自匯入後未變更；只寫已確認且有勝出答案的格，讀回查證成功才提供原表連結。另存完成副本仍可選用，來源快照不寫答案。支援範圍見[Google Sheets操作指南](../GOOGLE-SHEETS.md)。原表寫回的增量規格見[OpenSpec變更](../../openspec/changes/export-original-guided-notes/specs/guided-notes/spec.md)。

**案例：** 在第二份線上測試表將首題答案格移一列；核對預覽後寫回，開啟匯入時的同一份線上原表，對照移動後的目標格、舊位置、未作答格及其他頁籤。Google回覆不明時先讀回查證。

## 九項擴充與驗收要點

|編號|規格|驗收要點|
|---|---|---|
|QF-B01|題文可開關，預設關閉；來源可為.xlsx或原生Sheets。|缺題文回到題號；不洩漏標準答案；開賽後鎖定。|
|QF-B02|CSV按每筆有效提交的小題列明細。|保留原順位、後到、錯誤及未判，不匯出未接受的提交。|
|QF-B03|明確設定可信區網才提供加入QR及連結。|只帶活動碼、不帶組密碼；預設本機模式無QR。|
|QF-B04|投影是獨立、安全的公開顯示。|不顯示教師控制、密碼或未公布結果；公布後由老師切換顯示。|
|QF-B05|提供速度、正確性模式。|正確性逐小題遞補，較早未判阻止採較晚者；公布鎖定。|
|QF-B06|結算顯示來源、回填格、未答及無勝出等統計。|沒有提交或待判時不計假答案；統計與各匯出一致。|
|QF-B07|教師按題及小題回顧。|區分對、錯與未判；速度模式不顯示答對率。|
|QF-B08|已公布後可同班準備下一份學習單。|沿用組別及登入；未開新輪前學生保留舊結果，歷史可查。|
|QF-B09|備課設定與映射可存草稿。|未存或未確認不能開賽；重開讀已存資料、切換來源清掉舊草稿。|

**附加復原：** 活動清單可刪除與復原；進行中及待查證的Google操作不允許刪除。答案格自動修復只先提議映射，教師仍需確認。

## 來源

[Guided Notes規格](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/openspec/changes/build-quizflow-v1/specs/guided-notes/spec.md) · [Google題文與開賽增量change](https://github.com/trueroyce/QuizFlow-OpenSpec/tree/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/openspec/changes/google-prompts-review-flow) · [九項規格與案例](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/docs/NINE-ITEMS-HANDOFF.md) · [Google操作與輸出邊界](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/docs/GOOGLE-SHEETS.md) · [共同驗收](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/common/ACCEPTANCE.md)

同一份交付：[專案提案](proposal.md) · [技術設計](design.md) · [任務與驗證](tasks.md)

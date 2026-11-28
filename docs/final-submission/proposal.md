# QuizFlow OpenSpec專案提案

**課程：** NCU SE6005軟體工程期末專題  
**交付基準：** [OpenSpec正式主分支提交 08e0b9d](https://github.com/trueroyce/QuizFlow-OpenSpec/tree/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098)

## Why｜要解決的問題

教師使用填空式Guided Notes安排小組搶答。原流程要回收學習單、輪流請學生到黑板作答，再人工整理誰先答、哪個答案應填入哪一格。QuizFlow把備課、分組、收件、公布結果與回填整合在同一個課堂流程。系統必須特別處理三個問題：不同學習單的題目和答案格位置會變；同組多人可能同時送出；老師與學生在活動進行中能看到的內容不同。

## What Changes｜交付範圍

- **備課與分組：** 教師建立活動與組別、匯入Guided Notes、核對答案格；學生用活動碼、組別和組別密碼加入，同組可以多裝置登入。
- **全題搶答：** 教師開放全部題目，由伺服器排定有效提交順位。同組同題只接受首筆，之後由其他組提交的答案仍保留。題組所有小題須同次送出。
- **監看與結算：** 教師看得到各組進度，學生賽中只能看自己的組別；結束後依速度模式或教師逐小題判定發布結果，並產出CSV與學習單完成版。
- **九項擴充：** 題文開關、提交明細CSV、區網加入QR、獨立投影、正確性模式、結算統計、按題回顧、同班換單與備課草稿。跨組比較以共通業務規則與相同測資為基礎，不要求兩組使用同一技術。
- **本機交付：** 由專案啟動網站、API及嵌入式PostgreSQL；預設本機操作，區網QR須明確開啟。不包含公開網際網路部署、自動評分或跨班級總排名。

## Capabilities｜規格拆分

原始OpenSpec change依活動身分、學習單處理、搶答、同步、教師端、學生端、結果與網址匯入拆出八個capability。九項擴充沿用既有業務能力；「原生Google Sheets可顯示題文」等更新另有增量規格。完整FR不在本文件另外編號，從正式追溯表連回原始故事、決策、規格和任務。

## Impact｜範圍與需要確認的交付差異

根據課程要求，主流程需讀寫線上Google Sheets，且不得硬編答案格。OpenSpec由教師用Google Picker選取線上試算表與輸出資料夾，匯入時建立來源快照，賽後在另一份**線上Google Sheets答案完成副本**寫入勝出答案並讀回查證。原試算表及快照不改動。這不是回寫同一份Google原表；**助教是否接受完成副本作為繳交方式尚未確認**。本機.xlsx與公開網址下載都是備援，不能替代線上讀寫。此差異也必須反映於Demo與繳交說明。

## Success Criteria｜驗收標準

1. 從兩組學生加入、老師開賽、搶答至結算，狀態同步且學生無法預覽其他組作答；同組近乎同時送出仍只有一筆有效。
2. 使用官方單題、題組及不同格位的Guided Notes，核對題數、確認映射，寫入正確答案格，未作答或非目標格不變。
3. 實際打開線上完成副本，核對答案、版型及原表未動；系統顯示成功不等於真人驗收，也不等於助教接受輸出方式。
4. GitHub四份OpenSpec文件、程式與Demo一致；Demo不超過5分鐘，包含教師與至少兩組學生畫面。逐項證據須區分自動、人工與待測。

## 來源

- [原始OpenSpec proposal](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/openspec/changes/build-quizflow-v1/proposal.md) · [主規格與capabilities](https://github.com/trueroyce/QuizFlow-OpenSpec/tree/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/openspec/changes/build-quizflow-v1/specs) · [47條FR追溯](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/docs/TRACEABILITY.md)
- [九項操作交接](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/docs/NINE-ITEMS-HANDOFF.md) · [Google Sheets現行流程](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/docs/GOOGLE-SHEETS.md)

同一份交付：[需求規格](spec.md) · [技術設計](design.md) · [任務與驗證](tasks.md)

# 文件整理與歷史

本次整理以OpenSpec遠端commit `79563b5bb2115c6ecec140d6b7910f2ac777f470` 為起點。獨立staging不更改遠端；正式採用時以一般新commit提交，不force push、不改寫既有Git歷史。

## 精簡原則

保留原生Change、47 FR、10 DEC、48個Requirement、56個Scenario、33項初始任務與85筆驗收規劃；刪除僅導向的相容檔與重複渲染，不刪規範。common/七檔逐位元不變。保留prompts/根入口，因共同BASELINE固定引用此路徑，不用symlink。

[全部舊路徑對照](FILE-MOVES.csv)記錄移動／合併目的。舊規格與報表仍可從來源commit及Git歷史追溯；import/是原始規格包歷史，不當成現行檢查。

## 先前基線整合紀錄

# 2026-11-05 共同基線整合紀錄

## 整合結果

- 沿用原 OpenSpec OS-draft-1.1／Spec Kit v0.1 的規格、設計、任務、追溯與未執行驗收表，不重新初始化專案或產生應用程式。
- `common/` 的七份檔案逐位元複製自同一份已整理來源，為兩組唯一現行共同快照。舊 baseline 路徑保留導向頁，避免多套正文競爭。
- 新增 `prompts/STARTER-PROMPT.md`，說明先規格交接、後授權實作的順序。
- 47 條 FR 語意不變。FR-M07 的七個 `[P0]`／`[P1]` 標記只統一 Markdown 跳脫，需求仍為 v1.3。
- 修正舊「第三個共同 Repo」說法：只維護兩個 Repo 的同版快照；不另建第三個 Repo。
- 更新完成狀態：兩組規格包已存在；官方工具檢查、產品驗收、影片與最終提交各自需真實證據。
- 共同限制補齊跨重啟的工作階段與必要伺服器金鑰配置。數值、文字語意與限流語意維持同一提案；不提交任何真實金鑰，也不把提案當成新 DEC。
- 舊驗證報告與來源 manifest 只保存在 `docs/import-history/` 作歷史；本版校驗清單以根目錄檔案為準。

## 維持開啟的事項

EXT-01／02（課程接受 .xlsx 中介與完成版副本）、EXT-03（截止時區／提交入口）、共同限制正式核定、所有產品測試、Spec Kit 真實 PNG／人工看圖、圖碼一致性、兩部各 ≤5 分鐘 Demo 均未由本次資料整理完成。

這是文件與資料整合，不是 OpenSpec／Spec Kit 官方 CLI 執行證明，亦不是程式可運作或課堂已驗收的證明。Notion 原文中的狀態是匯出時來源快照，後續進度應以本 Repo 真實 commit 與 evidence 更新，不私改共同快照。

## 獨立審查修正（2026-11-05）

- OpenSpec 的「目前僅規劃」改為明確實作指示與必要審查完成前不實作，不再永久阻止之後 Apply。外部操作仍須對應授權，PASS仍須實測證據。
- Spec Kit 人工驗收、SF01～SF07與圖碼審查一律以 NOT_RUN／PASS／FAIL／BLOCKED記驗收。尚未實作或未啟用屬進度／原因，不另創驗收status；排定但受阻可記BLOCKED與原因。
- Spec Kit plan與tasks對齊：T003盤點版本，T004於G2核准後才產出lockfiles。
- 47 FR、DEC、P0／P1與共同common/七檔未更動。

- 文件validator：恰75任務只限`--initial`；日常模式保留T001～T075且ID唯一，允許追加補救任務。以臨時複本追加T076驗證預設通過、初始模式拒絕，重複T075則預設拒絕；未改動Repo實際任務。

- 共同限制validator改為PROPOSED／APPROVED的合法狀態檢查；APPROVED須雙組代表、含時區核定時間與證據連結。只有`--initial`強制仍為草案。以臨時合成資料驗證合法轉移與缺證據拒絕，未生成實際核准。Spec Kit協作表改為Repo已建立、PR/review證據待補。

- T004的plan對照正規式允許`[ ]`、`[x]`、`[X]`；只有`--initial`要求全部未勾。檢查兩份validator無其他固定未勾正規式，並以臨時複本測T004大小寫勾選及兩組全部任務勾選，預設皆通過、初始模式皆拒絕。


## 原始校核紀錄

# 文件校核修訂

## OS-draft-1.1｜2026-11-04

共同需求仍是CURRENT-FRD v1.3含§15–16；47 FR、DEC-001～010與P1範圍沒有更動。此版本只修正規劃文件，不是產品release或正式Git tag。

1. **跨組登入限流提案一致化**：兩包統一每（輸入活動碼、目標組別、伺服器辨識來源）rolling60秒內10次失敗，門檻後退避60秒；清楚列出第10次／後續、Retry-After及不延長封鎖語意。仍待兩組實際成員核定，不能寫成老師規定或已核准DEC。
2. **加入與結束競態明確化**：密碼hash在活動鎖外驗證；取得與end相同Activity鎖後重查phase／group／密碼版本，再原子建立session並commit後核發cookie。加入先成立可作既有成員讀ENDED結果；結束先成立則無新身分。
3. **驗收補強**：FR-M01-07新增兩個QF-S04 scenario；H18與tasks2.3補入join/end兩種barrier順序。仍使用原85個驗收ID，不把子案例增加當作產品測試已執行。
4. **重驗文件**：56個Scenario、47條追溯、33個未勾選實作待辦、85個NOT_RUN證據列；最後結果見quality/DOCUMENT-VALIDATION.md及JSON。

沒有執行產品程式、OpenSpec CLI、真資料庫或瀏覽器測試，沒有建立GitHub或提交課程表單。EXT-01／02／03仍開啟。

## 獨立審查後修正

初始交接回歸程式不再列為日常門檻；有Apply／Archive等進度時清楚SKIP。日常仍跑validate_documents.py。proposal的Impact僅將舊quality路徑改為common/與docs/，未更動需求。Starter Prompt改成按階段選審查段或已獲准實作段，不整份混貼。

## SHEETS-FEASIBILITY-r1工程前置修訂

從e0245a93cd2a5613ee55eeaf5ea2952943e3b15b的完整遠端快照另建staging。新增共同Sheets附錄與GS-F01～08，1.5文件準備／3.6早期spike，7.4依賴3.6；保留33原task ID、47FR、DEC及P1分類、xlsx與EXT01/02。所有案例仍NOT_RUN，未做OAuth／copy／write／產品實作。歷史報告只代表當時快照。

### 本修訂獨立審查修正

來源指紋包含所有答案原值；完成版比對以expected_write_set E＝實際written_cells W為前提，只豁免W的精確答案值差異，未作答格與格式不豁免。runtime機器verified與GS-F04／08人工驗收分開，不要求每次匯出等人看表。OpenSpec檢查原始與選定Change中明列task ID依賴及manifest登記邊的未知ID／循環；未結構化群組敘述仍需人工審查，不冒稱全部自然語言DAG已解析。

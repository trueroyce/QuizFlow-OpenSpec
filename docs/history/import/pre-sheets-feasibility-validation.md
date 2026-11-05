# OpenSpec精簡版文件檢查｜2026-11-05 UTC

本報告對象是獨立staging精簡版，尚未推送。來源為Git commit `79563b5bb2115c6ecec140d6b7910f2ac777f470`。此輪僅整理文件入口與檢查器，不是產品驗收或官方OpenSpec流程執行。

## 實跑結果

在Repo根目錄執行：

```sh
python3 tools/validate_documents.py --initial --peer ../quizflow-repo-staging/quizflow-speckit
python3 tools/test_document_validation.py
```

`--peer`取決於本機另一Repo的位置，請改成實際路徑。兩個命令皆退出0。

文件檢查：

```text
PASS: FR declarations match the versioned baseline count
PASS: shared acceptance IDs cover every FR
PASS: confirmed DEC IDs match baseline
PASS: common file identities match manifest
PASS: peer common files are byte-identical
INFO: selected change: openspec/changes/build-quizflow-v1
PASS: proposal, design and tasks exist
PASS: capabilities come from proposal, not a fixed count | 8 capabilities
PASS: behavior requirements have executable scenario structure
PASS: selected task IDs are unique and checkboxes permit progress
PASS: one trace row per current FR
PASS: FR/story/spec/test/task trace resolves before and after Archive
PASS: original task IDs retained; additions allowed
PASS: ledger retains shared and risk cases without duplicate IDs
PASS: product status vocabulary is valid
PASS: executed or blocked cases include evidence fields
PASS: shared limits have a supported state
PASS: approved limits have joint-review evidence metadata | format check only; humans verify authenticity
PASS: current local Markdown links resolve
PASS: initial change is active and has original task set
PASS: initial snapshot tasks are all unfinished
PASS: initial product tests are all NOT_RUN
PASS: initial shared limits remain proposed
NOTE: No official OpenSpec CLI, Apply, Sync, Archive, product, DB, workbook, browser or manual acceptance was executed by this script.
SUMMARY: 22/22 document checks passed.
```

初始交接專用臨時複本回歸（不是日常必過門檻）：

```text
PASS: original snapshot default (exit 0, expected 0)
PASS: original snapshot initial (exit 0, expected 0)
PASS: Apply-style completed checkboxes with spaces (exit 0, expected 0)
PASS: handoff-only suite skips progressed Apply snapshot (SKIP is explicitly not PASS)
PASS: initial mode rejects completed tasks (exit 1, expected 1)
PASS: additional unique task allowed (exit 0, expected 0)
PASS: duplicate task rejected (exit 1, expected 1)
PASS: new declared capability, no fixed count (exit 0, expected 0)
PASS: undeclared capability rejected (exit 1, expected 1)
PASS: Sync/Archive-shaped layout auto-selection (exit 0, expected 0)
PASS: handoff-only suite skips archived snapshot (SKIP is explicitly not PASS)
PASS: archived change explicit selection (exit 0, expected 0)
PASS: initial mode rejects archived completed layout (exit 1, expected 1)
PASS: next active change with original FR trace in archive (exit 0, expected 0)
PASS: ambiguous active changes request explicit selection (exit 1, expected 1)
PASS: explicit selection resolves multiple active changes (exit 0, expected 0)
PASS: PASS without evidence rejected (exit 1, expected 1)
PASS: test status may progress with evidence fields (exit 0, expected 0)
PASS: APPROVED without evidence rejected (exit 1, expected 1)
PASS: APPROVED with synthetic joint evidence fields (exit 0, expected 0)
PASS: initial mode retains proposal-only state (exit 1, expected 1)
PASS: broken current local link rejected (exit 1, expected 1)
PASS: original required task cannot silently disappear (exit 1, expected 1)
SUMMARY: 23/23 regression expectations passed.
NOTE: Temporary synthetic layout simulations only; no OpenSpec CLI, product implementation, live approval, Apply, Sync or Archive was performed.
```

## 內容保全核對

- 59檔精簡為48檔，根目錄15項改為8項。原生openspec/、共同common/與單一prompts/入口保留。
- common/七檔與定稿來源及另一Repo逐位元一致，47 FR、10 DEC、62項共同驗收未改。
- 八份capability規格與design.md逐位元一致，48個Requirement、56個Scenario均保留。proposal.md僅將Impact舊quality路徑改為common/與docs/。
- 33個原始任務文字僅調整PARITY路徑，未勾完成。85筆初始驗收ledger逐位元一致，全為NOT_RUN。
- 47列追溯欄位值保留；原spec_file改名initial_spec_file，另加穩定change欄位。十列DEC映射保留。
- 高風險案例內容保留，僅修改結果表的搬遷路徑。
- 舊路徑對照見 [FILE-MOVES.csv](../history/FILE-MOVES.csv)。path_retained僅表示路徑保留，不表示該檔未編輯；來源commit及既有Git歷史保存舊內容。正式採用應以正常新commit提交，不改寫歷史。

## 檢查界線

- 官方OpenSpec CLI不在本環境PATH，本輪沒有安裝或執行。官方status／validate及Apply／Verify／Sync／Archive均未實跑；不得將23項合成回歸描述為官方工作流程通過。
- 回歸測試僅適用初始交接快照，只在臨時複本改checkbox、加入合成能力、模擬Sync後主規格與Archive目錄，並測試歸檔後新Change。合成核定及測試證據不屬於實際專案，測完即清理。
- 自製validator只做輔助文件檢查，未完整實作OpenSpec官方schema、工具行為或語意比對。官方CLI與人工review仍須另做。
- 應用尚未實作；產品、工作簿、資料庫、API、瀏覽器、人工驗收均NOT_RUN。沒有新增真實學生資料、帳密或API key。
- 共同限制仍PROPOSED，EXT-01／02／03待外部明確證據。核定欄位的格式檢查不代表核定內容真實。

## 開發後再跑

日常不加`--initial`；完成任務、新增合法能力、累積有證據的測試結果均可持續驗證。多個Change時以`--change NAME`明確選取；歸檔後可指定完整歸檔名稱。`--initial`只適用最初尚未實作的快照，不應倒改實際進度以通過它。

## 獨立審查修正及進度情境實測

README日常命令僅保留`python3 tools/validate_documents.py`。`test_document_validation.py`明確限定初始交接，尚未實作的本次快照實跑23/23預期結果通過。

- 已勾任務的臨時複本：日常validator退出0；初始交接回歸程式輸出SKIP、未執行任何回歸且不標為PASS，退出0。
- 已Sync／Archive形狀的臨時複本：日常validator退出0；初始交接回歸程式輸出SKIP、未執行任何回歸且不標為PASS，退出0。
- 新任務、新活動Change、ledger已有結果或共同限制已核定，也不再把當前狀態當成最初fixture。一般文件錯誤仍由日常validator檢出，不應以SKIP取代文件驗證。
- 若日後需要重驗初始交接版本，另開Git worktree取出當時commit。不要取消真實任務勾選、清除證據或倒改核定狀態。
- STARTER-PROMPT明確分段選貼：審查用前半，已獲准實作用後半。共同common/沒有修改。

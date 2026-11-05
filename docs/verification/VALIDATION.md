# Sheets工程前置修訂文件驗證｜2026-11-05 UTC

工程文件修訂SHEETS-FEASIBILITY-r1；從已核實Git commit `e0245a93cd2a5613ee55eeaf5ea2952943e3b15b` 的48檔完整還原，本輪僅獨立staging，未推送。來源逐檔Git blob SHA吻合。

## 實跑命令與結果

```sh
python3 tools/validate_documents.py --initial --peer ../speckit
python3 tools/test_document_validation.py
```

兩命令退出0。--peer須按本機另一Repo位置調整。--initial現在對照manifest中的35個本修訂未實作任務；33個原始ID仍獨立保留。日常不加--initial；初始交接回歸不作日常門檻，已開始Apply或Archive時會清楚SKIP而不是PASS。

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
PASS: original and revised snapshot task IDs retained; additions allowed
PASS: Sheets appendix has eight distinct engineering cases
PASS: Sheets preparation, spike and P1 integration dependencies remain explicit
PASS: selected/original explicit and registered task dependencies use known IDs and are acyclic
PASS: Sheets capability keeps GS scenarios through active and archived layouts
PASS: ledger retains shared and risk cases without duplicate IDs
PASS: Sheets engineering cases are retained in the product ledger
PASS: product status vocabulary is valid
PASS: executed or blocked cases include evidence fields
PASS: shared limits have a supported state
PASS: approved limits have joint-review evidence metadata | format check only; humans verify authenticity
PASS: current local Markdown links resolve
PASS: initial change is active and has this revision task set
PASS: initial snapshot tasks are all unfinished
PASS: initial product tests are all NOT_RUN
PASS: initial shared limits remain proposed
NOTE: No official OpenSpec CLI, Apply, Sync, Archive, product, DB, workbook, browser or manual acceptance was executed by this script.
SUMMARY: 27/27 document checks passed.
```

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
PASS: selected new change explicit cycle rejected after original Archive (exit 1, expected 1)
PASS: ambiguous active changes request explicit selection (exit 1, expected 1)
PASS: explicit selection resolves multiple active changes (exit 0, expected 0)
PASS: PASS without evidence rejected (exit 1, expected 1)
PASS: test status may progress with evidence fields (exit 0, expected 0)
PASS: APPROVED without evidence rejected (exit 1, expected 1)
PASS: APPROVED with synthetic joint evidence fields (exit 0, expected 0)
PASS: initial mode retains proposal-only state (exit 1, expected 1)
PASS: broken current local link rejected (exit 1, expected 1)
PASS: original required task cannot silently disappear (exit 1, expected 1)
PASS: GS-F08 cannot disappear from ledger (exit 1, expected 1)
PASS: P1 integration cannot drop early spike dependency (exit 1, expected 1)
PASS: spike cannot drop preparation dependency (exit 1, expected 1)
PASS: capability retains full product E2E evidence case (exit 1, expected 1)
PASS: registered and Markdown cycle 3.6 -> 7.4 -> 3.6 rejected (exit 1, expected 1)
PASS: new task inline self-cycle rejected without manifest registration (exit 1, expected 1)
PASS: new task unknown explicit dependency rejected (exit 1, expected 1)
SUMMARY: 31/31 regression expectations passed.
NOTE: Temporary synthetic layout simulations only; no OpenSpec CLI, product implementation, live approval, Apply, Sync or Archive was performed.
```

## 保全與變更

- 47條FR宣告逐字不變，DECISIONS與SHARED-LIMITS逐位元不變；62個共同QF及原85列ledger資料不變。
- common新增第8檔SHEETS-FEASIBILITY；FRD只調工程路線，BASELINE／SOURCE-INDEX／OPEN-GAPS／ACCEPTANCE補版本與ENG-06參照。兩組八檔相同且manifest哈希完整。
- 新增1.5文件準備／3.6早期spike；7.4依賴3.6與5.1，P1 URL UI仍P1。8.1 GS-F08等待真實完整產品，不以固定fixture代替。
- 原八個capability保留；需求Requirement數仍48。新增GS-F01～08工程Scenario，不新增FR或改順位計分。
- 35項待辦全未勾；93列產品與工程驗收全NOT_RUN。完整原生來源、權限、snapshot、mapping、completed副本與讀回是待驗契約。
- 原始來源與本次文件變更清單在整理者交付的外部審查報告；舊文件驗證報告保存在docs/history/import/pre-sheets-feasibility-validation.md，僅代表舊快照。

## 沒有執行的工作

沒有新增OAuth、服務帳號、保存token或擴權；沒有修改官方原表或建立／回填Sheets副本；沒有產品程式或真實Sheets E2E。已有來源唯讀檢視另記READ_ONLY_REVIEWED，不能當GS產品PASS。

官方OpenSpec CLI／Apply／Verify／Sync／Archive未執行。回歸只測臨時文件複本的已勾任務、增加能力、歸檔形狀、新Change、依賴與證據檢查，不能當官方工具或產品流程成功。

EXT-01／02／03未關閉，SHARED-LIMITS仍PROPOSED。課程認可與工程可行性分開。所有未跑分支保持NOT_RUN，遇真實授權／環境阻擋才有事實地記BLOCKED。

## 獨立審查修正複驗

來源指紋包含所有格原值／型別／公式（含所有答案目標原值）；E由winner＋mapping推導，實際W必須等於E，完成版只允許W的精確答案值差異，未作答格與必要格式皆不豁免。runtime機器verified與GS-F04／08人工驗收分開，不強制每次匯出人看表。所有產品案例仍NOT_RUN。

依賴檢查涵蓋原始與選定Change中明列task ID及manifest登記邊。新增負測證明3.6→7.4→3.6、追加任務自循環、未知依賴、Archive後新Change自循環均退出1；目前合法文件27/27、回歸31/31。章節自然語言或群組前置未完整結構化，仍須人工核對。

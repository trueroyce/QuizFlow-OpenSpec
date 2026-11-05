# QuizFlow｜OpenSpec

兩組共同查看：[功能對照與證據](docs/FEATURE-COMPARISON.md)、[變更時如何一併更新](docs/FEATURE-COMPARISON-GUIDE.md)。對照表由既有追溯／ledger 產生並版控，不手改第二份狀態。

教師匯入Guided Notes，學生分組簡答搶答，結束後回填最快有效答案。共同需求為CURRENT-FRD v1.3；本Repo目前只有規格，尚無可執行產品，產品測試全部NOT_RUN。完整操作手冊由PM提供。

## 依課堂流程開始

| 步驟 | 打開／做什麼 | 完成條件 |
|---|---|---|
| 1. 讀需求 | [共同基線](common/BASELINE.md)、[FRD](common/CURRENT-FRD.md)、[決策](common/DECISIONS.md) | 知道47條FR、P0/P1與既定DEC；未決問題見common/OPEN-GAPS.md |
| 2. 審查Change | [changes目錄](openspec/changes/)中目前的build-quizflow-v1 | 看proposal（為何做）、capability specs（怎樣算合格）、design（如何做）、tasks（下一步） |
| 3. Apply | 收到明確實作指示後，從tasks選一個相依已滿足的任務，連測試一起做 | 真正完成才勾，不因文件產生就勾選 |
| 4. Verify | [驗收方法](docs/ACCEPTANCE.md)、[追溯矩陣](docs/traceability.csv)、[結果表](docs/evidence/test-results.csv) | 實測、人工驗收與證據，不能只聽AI說成功 |
| 5. Sync／Archive | 依實際安裝的OpenSpec流程更新[主規格](openspec/specs/)並封存Change | 實作與驗收完成後才做；不是Git push，也不是課程提交 |

第一輪沿用現有Change，不重新Propose另一份。後續新功能才建立新的Change。若build-quizflow-v1已歸檔，從changes/archive查歷史，不把它重新當成待實作。

**可貼給代理的指示只有一個入口：[STARTER-PROMPT](prompts/STARTER-PROMPT.md)**。前半為規格審查，後半明確標為獲准後的實作階段。協作約束見[AGENTS.md](AGENTS.md)。

## 規格在哪裡

標準位置為 `openspec/changes/<change>/proposal.md`、`design.md`、`tasks.md`、`specs/<capability>/spec.md`。目前八個能力對應如下，不是八套專案：

| 能力 | 需求 |
|---|---|
| activity-identity | M01 活動、身分與組別 |
| guided-notes | M02 匯入、映射與回填 |
| answer-racing | M03 有效提交與公平順位 |
| activity-sync | M04 同步與重連 |
| teacher-console | M05 教師操作 |
| student-experience | M06 學生體驗 |
| results-reporting | M07 結果與報表 |
| sheets-link-import | 共同P1 URL匯入補充，不新增FR編號 |

## 先做哪一件

先讀tasks第1組，確認共同限制、工具版本與未決外部風險。實作獲准後，先以1.5整理[Sheets可行性契約](common/SHEETS-FEASIBILITY.md)，獲准後做3.6真實來源→完整snapshot→動態映射→獨立completed副本→讀回的最小spike，與身分／交易基礎平行。保留.xlsx fallback，P1 URL UI仍在7.4，spike不等於完整產品GS-F08；不要先做動畫。技術堆疊仍是design中的提案，不能照搬投票器範例的記憶體儲存或重啟歸零。

## 檢查怎麼跑

在Repo根目錄執行（Windows若只有`python`，可用它取代`python3`）：

```sh
python3 tools/validate_documents.py
```

日常只需以上文件、追溯與證據欄位檢查，不是產品測試。本修訂尚未實作快照可加`--initial`；雙組比較用`--peer ../另一個Repo`；多個Change時用`--change 實際名稱`。已歸檔Change也可指定完整歸檔名稱。

`python3 tools/test_document_validation.py`僅供初始交接時回歸檢查器，使用當時快照建立臨時複本，不是日常必過門檻。Apply、Archive、測試結果或核定狀態已有進度時會顯示SKIP，表示未執行而非通過；不要倒改進度。若日後要重驗初始交接，在獨立worktree取出當時Git commit再跑。

官方工具命令與Codex聊天Skill不同。先用本機`openspec --version`、`openspec --help`與實際生成的`.agents/skills`確認支援，再執行status／validate與Apply／Verify等流程。本文未宣稱已執行官方CLI。

## 需要時再查

- [目前狀態](docs/STATUS.md)、[外部未解問題](common/OPEN-GAPS.md)、[共同限制](common/SHARED-LIMITS.md)。
- [API契約](docs/API-CONTRACT.md)、[官方與變體fixtures](docs/FIXTURES.md)、[高風險測試](docs/HIGH-RISK-TESTS.md)。
- [雙組一致性](docs/PARITY.md)、[Demo與課程交付](docs/DELIVERY-PLAN.md)、[來源](common/SOURCE-INDEX.md)。
- [本次檢查](docs/verification/VALIDATION.md)、[整理及路徑遷移](docs/history/CHANGELOG.md)。

共同八檔保持兩Repo相同；47 FR、10 DEC、共同P1不能單組刪減。課堂期限原文2026-11-30 00:00（當日開始），時區與提交入口、.xlsx中介及完成版副本認定仍待確認。

文件修訂：SHEETS-FEASIBILITY-r1。新增1.5／3.6後本次待辦35項、證據表93項；原33任務ID、47 FR與10 DEC保留。所有GS測試NOT_RUN，新增OAuth或持續憑證須當次授權，不能因文件寫了就自行設定。

檢查器會檢查原始／選定Change每個task明列的ID依賴與manifest登記邊之未知ID及循環；章節中未結構化的自然語言前置仍需人工確認。

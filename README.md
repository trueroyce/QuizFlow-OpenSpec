# QuizFlow｜OpenSpec

**第一版 Repo 資料：QF-STARTER-2026-11-05-v1｜CURRENT-FRD v1.3｜2026-11-05 UTC**

教師匯入 Guided Notes，學生分組簡答搶答，結束後回填最快有效答案。此 Repo 目前提供規格與開發交接，尚未包含可執行產品，所有產品驗收維持 NOT_RUN。

## 從這裡開始

完整操作手冊由 PM 提供；本 Repo 不另附手冊或課堂 PDF。

1. [共同基線與來源](common/BASELINE.md) → [完整 FRD](common/CURRENT-FRD.md) → [現行驗收](common/ACCEPTANCE.md)。
2. [已確認決策](common/DECISIONS.md)、[未解事項](common/OPEN-GAPS.md)、[共同限制提案](common/SHARED-LIMITS.md)。
3. [完整第一版 Prompt](prompts/STARTER-PROMPT.md)：可直接交給開發代理，先審規格再等實作指示。
4. [本組協作規則](AGENTS.md)、下方工具文件索引。
5. [目前狀態](docs/STATUS.md)、[整合差異](docs/BASELINE-MIGRATION.md)、[本次驗證](VALIDATION.md)。

`common/` 是兩組相同的七檔共同快照；舊 baseline 路徑只是導向頁。兩組不另建第三個共同 Repo。`BASELINE-MANIFEST.json` 和 `SHA256SUMS.txt` 可查核檔案，版號不是 Git tag。

## 文件檢查

以 Python 3 執行 `python3 tools/validate_documents.py`；首次快照另加 `--initial`。不需啟動資料庫，也不會連外或改檔。要比較另一組，使用 `--peer ../另一個repo目錄`。這只檢查文件、追溯、狀態及共同檔案，不能取代框架 CLI、PNG 看圖或產品測試。

課堂截止原文為 **2026-11-30 00:00（當日開始）**；時區、提交入口與 .xlsx／原件副本的課程認定仍待確認。

---

## 本組規格與開發導覽

**版本：OS-draft-1.1 · 2026-11-04 · 文件草案，尚未實作。**

這是 OpenSpec 小組的獨立實作藍圖，不是可執行產品、也不是測試通過報告。與 Spec Kit 小組共用 **CURRENT-FRD v1.3（含 §15–16）、47 條 FR、DEC-001～010、同一 P0／P1 目標**；技術設計與程式碼可不同，使用者可見行為必須一致。

## 先讀這四份

1. [proposal.md](openspec/changes/build-quizflow-v1/proposal.md)：做什麼、為什麼、功能邊界。
2. [spec.md 功能索引](spec.md)：8 個 capability、47 條既有 FR 和 Google Sheets URL 共同 P1 補充。
3. [design.md](openspec/changes/build-quizflow-v1/design.md)：獨立技術選擇、交易順位、權限、動態映射。
4. [tasks.md](openspec/changes/build-quizflow-v1/tasks.md)：有依賴、驗證方式與文件證據的待辦；全部未勾選。

課堂所稱 **proposal／spec／design／tasks** 分別對應以上檔案。`spec.md` 是導覽，完整規格在 `openspec/changes/build-quizflow-v1/specs/<capability>/spec.md`，並非缺少 spec。新功能尚未實作，因此不將 delta spec 假裝成已完成的 `openspec/specs/` 基線，不執行 archive。

## 開發前最重要的五件事

- **最快有效提交 ≠ 正確答案**。不做 AI 判分、答對率、積分或重開活動。
- 不固定答案格位置。每次解析建立「穩定題目 ID → 工作表＋可寫入主格」映射，人工確認後凍結。
- 伺服器對提交與結束產生唯一序列；同組同題只有一筆有效提交，第一名後其他組仍可答。
- WAITING／ACTIVE 的學生資料不得含他組答案、進度、順位，連原始 API 回應與同步版本號也要檢查。
- `.xlsx` 中介和完成版副本是否符合課程 Google Sheets 要求，**EXT-01／EXT-02 未解決**。可以平行開發，不能宣稱已獲助教接受。

## 範圍與交付

P0：教師／學生權限、建組、單題動態匯入與校正、全題開放、首次有效提交、後續順位、同步／重連、賽中保密、結束結果、原工作簿完成版。

共同 P1 目標：題組完整提交、CSV、勝出／參與摘要、可略過揭曉效果、Google Sheets URL 匯入。P1 排在 P0 之後，不代表任何小組可以自行刪除；若需縮減，兩組共同記錄變更。

- [共同限制提案](docs/SHARED-LIMITS.md)：有具體值，仍待兩組實際成員確認，不是教師規定。
- [47 FR 追溯矩陣](quality/TRACEABILITY.md)／[CSV](quality/traceability.csv)。
- [驗收計畫](quality/ACCEPTANCE.md)／[高風險可重現案例](quality/HIGH-RISK-TESTS.md)。
- [空白測試結果表](evidence/test-results.csv)：所有產品案例均為「未執行」。
- [時程與評分證據](docs/DELIVERY-PLAN.md)／[跨組功能一致性](quality/PARITY.md)。
- [文件靜態檢查報告](quality/DOCUMENT-VALIDATION.md)：僅驗證文件覆蓋、格式與交叉引用。
- [本次校核修訂](docs/REVIEW-CHANGES.md)：限流提案一致化與join/end競態補強。
- [需求來源](common/CURRENT-FRD.md)／[來源清單](docs/SOURCES.md)。歷史測試草案保留在來源檔，不凌駕現行 QF 案例。

## OpenSpec 操作建議（尚未執行）

文件採官方 spec-driven change 結構；使用團隊核定的 OpenSpec 版本後再記錄工具版本及輸出：

```sh
openspec status --change build-quizflow-v1
openspec validate build-quizflow-v1 --strict --no-interactive
```

本包未安裝或執行 OpenSpec CLI。實作需另獲工作指示。待實作、測試、人工審查及跨組核對完成後，才考慮 archive 與正式基線標記。不要把「文件存在」當成「產品已通過」。

## 最終期限

課堂原文：**2026-11-30 00:00**，即當日開始，不能理解成 11/30 晚間。課程時區與提交表單入口仍待確認。內部目標 11/28 完成可交付內容，11/29 按核實時區提交；Google 表單成功送出才算完成繳交。

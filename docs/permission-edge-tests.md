# 例外與權限回歸（2026-11-22）

本次是開發端自動化 Verification，不代表獨立人工 V&V 或完整安全稽核。
基底：`c02f4e136b586c7bc99cb77850a228c2fe6ca95c`；實際測試檔隨本 PR 提交。

## 新增範圍與追溯

`tests/permission-edges.test.ts` 對應 FR-M01-04／QF-M01-04 的教師權限邊界，以及 QF-B03／B05／B08 的新增教師操作。
以真實 PostgreSQL 與 API injection 執行 3 階段 × 5 身分 × 6 路由，共 90 次拒絕請求。

- 階段：WAITING、ACTIVE、ENDED，透過合法教師 API 推進。
- 身分：匿名、學生、其他擁有者、已登出但重送舊 cookie、閒置超過 8 小時的教師。
- 路由：輪次清單、加入連結、設定、判分、公布、下一輪。
- 預期：其他擁有者回 403，其餘回 401；錯誤回應不得包含組別密碼。
- 每次請求後逐列比對活動、組別、題目、提交、判定與事件資料；任何非授權修改都使測試失敗。
- 合法教師讀取輪次及啟動／結束成功作為正向控制。公開投影不是教師限定端點，沿用 nine-items 的去敏測試。

## 重跑

依環境說明安裝依賴，使用 Node 24.22.1：

```sh
pnpm test:permissions
pnpm exec tsx --test tests/permission-edges.test.ts tests/product.test.ts tests/nine-items.test.ts
```

Windows 實測以 portable Node 直接呼叫 `node_modules/tsx/dist/cli.mjs`，避免環境既有 pnpm store 設定差異。
TEMP／TMP 指向可寫入的 ASCII 路徑；QF_DATA_DIR 指向該目錄下每次新建的 `qf-regression-<UUID>`，不可指向課堂資料。
測試自動挑選 DB port、建立獨立資料庫並在 finally 停止；不使用運行中的課堂 DB。

## 實際結果

| 執行 | 結果 |
|---|---|
| 初次新增測試 | 環境失敗：暫存目錄 mkdir EPERM，未進入產品驗證 |
| 授權暫存寫入後重跑新增測試 | PASS，16 tests（1 父測試＋15 身分／階段子測試），0 skipped |
| 上述三檔回歸 | PASS，49 tests，0 failed／0 skipped，91.64 秒 |

既有回歸包含空答案、未開始／已結束、重複提交、跨活動、錯誤映射、未公布結果保密、判分／公布競態、輪次隔離與重新啟動。
未發現需修改產品程式的缺陷；新測試已加入預設 `pnpm test`。
沒有改 API、資料模型或架構，圖檔無需修改。未執行真實 Google、手機／教室驗收及全套 frontend/build；不把本次結果擴寫為全產品 PASS。

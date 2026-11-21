# 九項增量開發驗證｜2026-11-17

固定產品commit：`bb3c9fc9d6db71ea12716d1271c09936fa7aaf7c`，起點main`00172f9`，分支work/annie-nine-items。記錄時間2026-11-17T04:19:05+08:00。Codex自動化與IAB實際操作，**不是使用者人工簽核或新同學獨立V&V**。

## 實跑命令與結果

- `pnpm test`：**81 tests、81 pass、0 fail、0 skip**（含父案例，不是81項課程案例），包含全部舊競態／權限／傳輸回歸、本輪輪次及判定、004→005真實升級、投影入口及Google模型；[完整輸出](nine-items-20261117-tests.txt)。
- `pnpm build`：含TypeScript檢查，退出0，獨立index.html及projection.html都產生；`pnpm openspec validate build-quizflow-v1 --strict --no-interactive`退出0；[建置紀錄](nine-items-20261117-build.txt)。
- 文件檢查22/22，原47 FR／10 DEC與歷史93案例保留，新九項另列；[文件輸出](nine-items-20261117-documents.txt)。文件檢查不能代替產品或人工V&V。
- [機器／UI摘要及完整測資hash](nine-items-20261117-summary.json)。固定環境macOS ARM64、Node24.22.1、pnpm11.25.0、PostgreSQL17.11。

## 產品驗證

- B01：官方單題6/6、題組4/6、移位及缺題文；題目欄與小題提示配對，不拿標準答案欄或答案格當題文。off/on兩場相同提交與順位，完成版每個解壓entry完全相同。member off時沒有隱藏prompt或plan，on時無答案格／標準答案。
- B02：有效但後到、錯誤、未判定全保留。整合案例9筆有效整題提交→16筆小題CSV列，含header共17列，其中3個winner；CSV與Excel分開、公式開頭保留文字，無效題組不列。
- B05／06／07：A第1對／錯，B第2對／對，小題各自winner；較早未判不可提前公布，後順位可未判。全錯與無提交分開、部分小題有winner，實際填3格、未答1題、整題無winner1題、無winner小題2個，原始rank1–5不變。5組只判2組是1對1錯3未判，不顯示假50%；另一小題全判才顯示2/5。
- 公布／改判用獨立DB連線barrier測兩個先後：先公布則改判409；先改判則公布反映新結果。公布後API及DB trigger鎖住判定，teacher/member/projection／下載都引用同一winner。correctness未公布，member只有own／等待，results路由403，projection結果與所有正式下載拒絕；teacher仍可判定與看進度。
- B08：同班根組別／密碼／session不變，備課保留上一輪已公布結果，開始才released切題；新輪舊／缺roundId409。歷史來源、結果、Excel解壓內容與CSV不變。mode沿用但下一輪開賽前可改；沒有跨輪總榜。004舊資料庫先放入來源／已結束提交／teacher+member sessions／加密Google紀錄，再套005兩次，資料原樣、舊登入與完成版仍可用。
- B09：實際交換H5/H6映射後手動儲存、重開仍在，再還原；settings保存，未存dirty可辨且禁UI開賽；錯誤或未知不直接顯示已存。
- B03／04：QR用明確私網URL及原組密碼驗證，無LAN設定回null＋說明，不產假QR；URL只帶code，本機PNG生成測試通過。投影使用獨立HTML與public最小DTO，無管理／組密碼／未公開答案，只有手動切結果。
- Google：27項Google模型／OAuth及流程測試均用模擬外部傳輸，本輪新增correctness按小題分組回填及同班新輪、舊原生完成版保留。沒有重新做真實Google帳號grant、copy/write或把11/7真實證據換版本冒用。

## 實際瀏覽器走查

UI於開發工作樹執行，正式投影入口與dirty保護修正後重驗；固定bb3c9fc後完整重跑81項（含後續收斂的題目欄解析）。沒有宣稱在固定commit後再用實體手機重跑全部人工腳本。

因5173是另一份checkout在執行，本輪使用5174/3001/55433與隔離合成資料；未關舊服務。教師與A／B兩組在不同localhost主機隔離cookie，另外一頁獨立投影。A2同組重送由自動DB流程驗證，本次UI沒有冒稱另開實體A2手機。

1. 教師匯入題組，改correctness及題文開關，看到dirty→手動儲存。交換兩個答案格存檔重開可見，還原並確認。學生錯密碼拒絕、正密碼加入，題文與來源配對。
2. A先交CPU／合成錯答，B後交CPU／作業系統；教師收件後，學生與投影都等待。先判B第二小題對仍不能公布；A第一對、第二錯後，公布鎖定且A/B各勝出1次，回填統計2格。
3. 投影公布後只顯示可手動切換提示，[未自動揭曉](nine-items-20261117-project-unrevealed.png)；點後才出現[結果](nine-items-20261117-project-results.png)。
4. 準備第二輪時，[學生保留舊輪結果](nine-items-20261117-student-keeps-old-round.png)；第二輪改speed並開始，原登入變成[0/6新題](nine-items-20261117-student-next-round.png)，[投影清除舊結果](nine-items-20261117-projection-next-round.png)。第二輪零提交結束顯示0格／未答6題。
5. 第三輪草稿，確認映射後修改未儲存題文，[UI開賽停用](nine-items-20261117-unsaved-settings.png)。

## 失敗與修正記錄

- 初次舊競態測試barrier未看到新的根活動鎖SQL，造成測試逾時；恢復可觀測的SELECT *根鎖形狀後，完整原競態再跑通過，未刪barrier或放寬rank斷言。環境migration清單增加005後更新斷言。
- 新教師端點起初先驗body，未授權空body回422；改成先驗身分，401先於資料校驗。
- 首次投影hash頁曾沿用管理畫面，根因未完全確認；正式入口改為獨立projection.html，API與實際DOM再驗無管理內容。舊hash入口不列為正式投影入口。
- 一次臨時測資工具放/tmp無法解析repo依賴，移至tools可追溯後成功；沒有將缺fixture的第一次失敗算通過。
- common新增第9檔時manifest仍只列舊8檔，文件21/22；保留原hash並新增增量與peer同步待辦後22/22，未改validator掩蓋差異。

## 尚待正式驗收

實體手機掃碼／目標LAN可達性BLOCKED（本輪沒有啟用LAN或變更網路權限）；教室後排投影、Windows本輪、真實Google本輪、跨Repo共同測資配對及新同學獨立V&V均NOT_RUN。兩原始官方fixture與本輪候選shifted/missing檔hash如下，需由整合者讓兩版使用相同位元組，不能宣稱已跨組確認。所有本輪功能已實作且有開發驗證，不把手機／正式V&V勾成PASS。

- `official-single.xlsx`：`be4d9e89392d3ae089c66f86536130dd2904c00aad7346c54a4b65613bf6e788`
- `official-grouped.xlsx`：`931a5a5abf15d44ec1bce1eaebb06d5e082783d7baac70c1cd61dda3c23c7b2c`
- `shifted.xlsx`：`0084254f5f3be7a02772bf249957b42c6367f3979130153d9f99a74d2b88c4c9`
- `missing-text.xlsx`：`c8703dba374212ace182002b5275547acda368cd3b7c6a24ec89654f5a4d8490`

EXT-01／02依Royce最新手冊移出本輪.xlsx交付阻擋，不宣稱收到新的助教原始信件；EXT-03及共同數值核定無新證據。未Sync／Archive、merge、部署、寄信或課程提交。

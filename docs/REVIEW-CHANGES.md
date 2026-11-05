# 文件校核修訂

## OS-draft-1.1｜2026-11-04

共同需求仍是CURRENT-FRD v1.3含§15–16；47 FR、DEC-001～010與P1範圍沒有更動。此版本只修正規劃文件，不是產品release或正式Git tag。

1. **跨組登入限流提案一致化**：兩包統一每（輸入活動碼、目標組別、伺服器辨識來源）rolling60秒內10次失敗，門檻後退避60秒；清楚列出第10次／後續、Retry-After及不延長封鎖語意。仍待兩組實際成員核定，不能寫成老師規定或已核准DEC。
2. **加入與結束競態明確化**：密碼hash在活動鎖外驗證；取得與end相同Activity鎖後重查phase／group／密碼版本，再原子建立session並commit後核發cookie。加入先成立可作既有成員讀ENDED結果；結束先成立則無新身分。
3. **驗收補強**：FR-M01-07新增兩個QF-S04 scenario；H18與tasks2.3補入join/end兩種barrier順序。仍使用原85個驗收ID，不把子案例增加當作產品測試已執行。
4. **重驗文件**：56個Scenario、47條追溯、33個未勾選實作待辦、85個NOT_RUN證據列；最後結果見quality/DOCUMENT-VALIDATION.md及JSON。

沒有執行產品程式、OpenSpec CLI、真資料庫或瀏覽器測試，沒有建立GitHub或提交課程表單。EXT-01／02／03仍開啟。

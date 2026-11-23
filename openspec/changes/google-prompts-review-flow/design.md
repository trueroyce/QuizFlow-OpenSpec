## Decisions

1. 沿用nativeParserWorkbook→parseWorkbook產生的part.prompt，不額外請求Google、不取答案欄。移除Google來源特例，學生仍只在show_text為true時取得題文，且學生DTO不含plan／target／他組未公布答案。
2. 模式與題文依round ID、來源名稱、原生標記及題目ID序列重置；題目ID在重新匯入時重建。固定序列不受輪詢物件identity影響，保留正常未存修改。
3. ReviewAndStart以children呈現完整映射預覽後才呈現開賽卡。保留原本disabled條件並逐項解釋，不能繞過伺服器確認／階段鎖。
4. 不修改Google儲存、輸出、OAuth或資料目錄。測試用獨立PostgreSQL及模擬Google傳輸；執行中服務僅在commit/push後以原資料啟動。

## Risks and verification

題文無法辨識時退回題號，與Excel相同。測試原生開／關、小題對應、學生DTO、開賽後禁止改設定、重新匯入reset及輪詢不重置、儲存失敗可重試、核對區在開賽按鈕之前。既有Google正確性、換輪與輸出測試持續驗證非目標資料保護。

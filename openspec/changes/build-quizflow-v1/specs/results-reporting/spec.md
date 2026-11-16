# 結果與報表

## Purpose

用有效提交直接呈現每題唯一勝出者與全部後續順位，將答案安全回填到已確認原題位置，並提供共同延伸目標CSV、參與摘要及不阻礙結果操作的揭曉效果。

原生完成版採凍結snapshot另建副本，禁止寫original與snapshot；與.xlsx採相同確認mapping／winner語意。工程驗證GS-F03～08見common/SHEETS-FEASIBILITY.md；URL UI仍P1，早期spike不冒充完整產品。

## ADDED Requirements

### Requirement: FR-M07-01 每題一名勝出組別（最快有效提交），其餘組別保留順位。

系統 SHALL 滿足 v1.3／FR-M07-01（P0）：每題一名勝出組別（最快有效提交），其餘組別保留順位。

驗收：QF-M07-01。來源：PDF 最快組、DEC-004；US-019/020。

#### Scenario: QF-M07-01 現行需求驗收
- **GIVEN** A/q1的有效序列在B前，q2由B先答
- **WHEN** 展示最終結果
- **THEN** q1只A勝出、B保留第二名；q2獨立B勝出；不由頁面載入或裝置時間重新排序

### Requirement: FR-M07-02 教師可查看完整歷程

系統 SHALL 滿足 v1.3／FR-M07-02（P0）：教師可查看完整歷程；學生只在 ENDED 後取得他組結果。

驗收：QF-M07-02。來源：PDF 教師監控及學生保密；US-015/019/020。

#### Scenario: QF-M07-02 現行需求驗收
- **GIVEN** 同一活動有teacher與member且已有答案
- **WHEN** 分別於ACTIVE和ENDED查完整紀錄
- **THEN** teacher可讀完整有效歷程；member僅ENDED能讀他組資料，之前不可由隱藏UI預載

### Requirement: FR-M07-03 無人有效提交題目沒有勝出者

系統 SHALL 滿足 v1.3／FR-M07-03（P0）：無人有效提交題目沒有勝出者；不填寫假答案。

驗收：QF-M07-03。來源：無提交設計；US-020/021。

#### Scenario: QF-M07-03 現行需求驗收
- **GIVEN** q1無任何有效提交，僅有空白拒絕紀錄
- **WHEN** 結束活動並讀結果/匯出
- **THEN** q1無勝出者、無假rank；原答案格保持來源原樣，不填「null」或虛構答案

### Requirement: FR-M07-04 依教師已確認映射輸出獨立完成版 Guided Notes，保留原

系統 SHALL 滿足 v1.3／FR-M07-04（P0）：依教師已確認映射輸出獨立完成版 Guided Notes，保留原內容與必要版面格式。

驗收：QF-M07-04。來源：DEC-009/010；US-012/013/021。

#### Scenario: QF-M07-04 現行需求驗收
- **GIVEN** 教師把q1校正到新合法格，V1已凍結且活動ENDED
- **WHEN** 重複匯出兩次並與原檔/映射比對
- **THEN** 兩份完成版答案及位置一致，只填確認目標，原件不改且保留必要格式，不要求zip bytes一致

#### Scenario: QF-S08 文字而非公式或HTML
- **GIVEN** 已接受答案含 =1+1、+1、-1、@SUM(A1:A2) 或HTML標記
- **WHEN** 顯示結果並寫入工作簿／CSV
- **THEN** 全部作文字資料，不執行公式或HTML；必要CSV安全編碼可解釋且可核對原文。

### Requirement: FR-M07-05 CSV 匯出題號、小題、組別、答案、有效提交序號／順位及勝出標示

系統 SHALL 滿足 v1.3／FR-M07-05（P1）：CSV 匯出題號、小題、組別、答案、有效提交序號／順位及勝出標示，與畫面內容一致。

驗收：QF-M07-05。來源：PDF 額外 CSV；P1；US-022。

#### Scenario: QF-M07-05 現行需求驗收
- **GIVEN** 共同P1 CSV啟用，活動ENDED且含題組/多組/特殊文字
- **WHEN** 教師匯出CSV並核對正式結果
- **THEN** 每有效提交每小題一列，題號、小題、組別、答案安全表示、權威序號、rank及winner一致，無效請求不列入

### Requirement: FR-M07-06 組別勝出題數、有效參與題數摘要，不能視為答對率。

系統 SHALL 滿足 v1.3／FR-M07-06（P1）：組別勝出題數、有效參與題數摘要，不能視為答對率。

驗收：QF-M07-06。來源：產品摘要；P1；US-023。

#### Scenario: QF-M07-06 現行需求驗收
- **GIVEN** 共同P1摘要啟用且已知各組勝出/有效參與題數
- **WHEN** 查看結算摘要
- **THEN** 計數以題號競爭單位計，不按小題重複；標示勝出題數/有效參與題數，禁止稱答對率

### Requirement: FR-M07-07 簡潔的結算揭曉效果，不影響匯出或功能。

系統 SHALL 滿足 v1.3／FR-M07-07（P1）：簡潔的結算揭曉效果，不影響匯出或功能。

驗收：QF-M07-07。來源：產品遊戲化；P1；US-018/023。

#### Scenario: QF-M07-07 現行需求驗收
- **GIVEN** 共同P1揭曉啟用且最終結果已確定
- **WHEN** 播放、略過、減少動態偏好或直接操作匯出
- **THEN** 都能立即讀結果和操作，不因動畫改rank或阻擋功能


### Requirement: QF-B02 獨立CSV
系統 SHALL 依common/NINE-ITEMS-2026-11-16.md實作本項，保留既有FR身份；本增量對相衝突舊敘述優先，非重編FR。

#### Scenario: QF-B02 角色與邊界驗證
- **GIVEN** 兩組同題有效提交，含錯誤／未判與引號換行
- **WHEN** 教師或學生透過對應API／UI操作
- **THEN** 每小題一列，保留原rank／judgement／winner，和完成版分離且歷史可下載。

### Requirement: QF-B06 匯出統計
系統 SHALL 依common/NINE-ITEMS-2026-11-16.md實作本項，保留既有FR身份；本增量對相衝突舊敘述優先，非重編FR。

#### Scenario: QF-B06 角色與邊界驗證
- **GIVEN** 零提交／全錯／部分小題winner
- **WHEN** 教師或學生透過對應API／UI操作
- **THEN** 統計與真實回填集合共用結果，不把pending當無winner。

### Requirement: QF-B07 按題回顧
系統 SHALL 依common/NINE-ITEMS-2026-11-16.md實作本項，保留既有FR身份；本增量對相衝突舊敘述優先，非重編FR。

#### Scenario: QF-B07 角色與邊界驗證
- **GIVEN** 5組提交只判2組或題組某part未全判
- **WHEN** 教師或學生透過對應API／UI操作
- **THEN** 分類數正確；只全判且分母非零顯示accuracy，speed不顯示。

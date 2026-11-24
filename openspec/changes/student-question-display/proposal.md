## Why

使用者2026-11-24要求學生活動頁也顯示題目，並要求全部題目的投影從單列改為多欄。舊匯入會把show_text設false，開賽後又鎖定，既有活動無法補開；投影雖有題目卻需長距離捲動。

## What Changes

- 依本次明確需求，Excel與原生Google匯入後預設顯示學生題文，取代舊QF-B01預設關閉限制；教師仍可在備課手動關閉。
- 008新增可空student_text_enabled顯示專用覆寫；既有輪沿用原設定。新增teacher-only student-display，只能改題文顯示，ACTIVE／ENDED也可用，不解除模式／來源／映射／答案凍結。
- 學生作答與結果頁顯示各小題題文，缺題文清楚提示參考學習單。
- 全部題目投影改三欄，1050px以下兩欄、650px以下一欄；單題維持寬版。提交提示改緊湊標籤，長答案區可內部捲動。

## Capabilities

### New Capabilities

### Modified Capabilities
- `student-client`: QF-B01、FR-M06-02學生題文與缺文提示。
- `teacher-console`: 學生顯示專用控制與QF-B04多欄投影。

## Impact

新增008欄、student-display endpoint、匯入預設、snapshot顯示計算、學生／結果UI與響應式投影CSS。沒有改提交、順位、既有答案、Google權限或活動階段；SpecKit同步待整合者核對。

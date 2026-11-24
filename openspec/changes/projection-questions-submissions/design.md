## Decisions

1. 每輪projection_options獨立保存，預設三開關false、questionId=null，不沿用新輪。teacherAction套用owner／Origin與根活動交易鎖；支援WAITING、ACTIVE、ENDED調整，不修改凍結的mode/show_text或已公布判定。
2. 公開DTO傳liveQuestions的id／label／可選prompt，永不傳plan、target、密碼。showSubmissions才查本輪有效提交，傳groupName及questionId，不傳rank或全域event counter；showAnswers才附answers，僅限焦點題。query參數不能擴權。
3. 原始作答顯示與正式publication分離：教師明確開啟可在ACTIVE或未公布ENDED呈現原始作答，但results=true仍須ENDED且published，不能偷看勝出／判定。學生snapshot未變，仍僅本組資料。
4. 公布結果在showAnswers=false時移除row.answers及winner.answer。displayKey取有效公開選項雜湊；gate將round／phase／publication／displayKey變化都視為失效，避免關閉答案或換輪後延遲舊結果覆蓋新畫面；保持有效ticket可回報請求失敗。離線不渲染舊live/result。
5. 投影題文與學生show_text獨立，單題或題組按原part對應，缺文字回退題號提示。提交成功不標答對／勝出；文字經React顯示，不執行HTML。

## Rollout

007只新增JSON欄，既有輪預設不公開。更新前正常停機備份，沿用原資料目錄／Google加密金鑰／LAN。教師需重新整理並在投影內容控制勾選與儲存，才顯示題目／提交提示；答案預設隱藏。測試不動真活動設定。

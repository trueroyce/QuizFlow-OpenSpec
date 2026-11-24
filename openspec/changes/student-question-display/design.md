## Decisions

匯入在WAITING同時設定show_text與student_text_enabled為true，原settings儲存也同步兩者。snapshot使用student_text_enabled ?? show_text；008欄預設NULL，不回填或改寫舊輪。開賽後以新端點只更新override，不改既有show_text／mode，資料庫round frozen保護保留。

學生只取自己原DTO，prompt之外沒有plan／target／他組答案。Result元件僅呈現已有prompt，投影仍依自己的showQuestions控制，不共享學生開關。

投影全部題目使用三／二／一欄grid；收件狀態為短標籤、單題保留大字。答案區太長時內部捲動，題文不截字、不刪內容。測試以合成六題在實際瀏覽器確認一畫面可見六題原文。

更新前commit/push、備份原資料並核對簽章；原活動設定不擅自更改。既有活動需教師在「學生頁題文」開啟後儲存，學生會依輪詢更新，不需重開活動。

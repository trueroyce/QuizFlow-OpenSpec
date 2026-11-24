# 學生題文與多欄投影｜2026-11-24

本次先pull main，接續PR #12（ead0ecf／e9d3778）不丟棄未合併工作。使用者先要求學生頁也顯示題目，後補充投影希望全部題目由列改欄，兩項一起完成。

Excel／Google匯入預設學生題文開啟；備課settings可關。008新增可空student_text_enabled，既有活動仍沿用保存值；新student-display只改顯示override，已開賽或結果頁也可調整，不修改模式、映射、原文、活動階段、答案與順位。學生作答與結果頁顯示各小題prompt，缺題文說明需參考學習單。投影題文開關仍獨立。

投影選全部題目時寬螢幕三欄、1050px以下兩欄、650px以下一欄；單題維持寬版。狀態改緊湊chips；多欄長答案區可內部捲動，原題文不截斷。

完整140/140測試通過，0失敗／取消／跳過，約58.2秒。新增／調整回歸涵蓋Google及Excel預設開啟、明確關閉時不回prompt、ACTIVE可改顯示但mode鎖仍在、答案原文與順位完全相同、單題／題組／缺文／結果頁及教師顯示操作。實際隔離瀏覽器用合成活動確認三欄六題，以及學生頁顯示完整題文、舊已提交答案仍鎖定。兩張證據保存在本機「投影六題三欄_合成驗證_2026-11-24.jpg」「學生頁顯示題文_合成驗證_2026-11-24.jpg」，無真Google／手機宣稱。

原始回歸紀錄student-text-columns-tests.txt。後續CSS／multiple class調整有實際畫面與針對性測試；交付前完成build、OpenSpec strict與文件檢查。原活動不自動改設定，現有ACTIVE老師可在新「學生頁題文」開啟，無須重開。更新服務前先備份，沿用原資料／Google與LAN，完成後補記。


更新完成：功能commit `7c6d78c` 已push，Ready PR #13（接續 #12）。原服務停止後先做離線完整備份，再於原repo切到feat/student-question-display並啟動，008已套用。持續使用原QF_DATA_DIR與192.168.0.89:5173區網入口，未提交任何真活動測試答案、未修改既有活動顯示設定或階段。

重啟後health為ok/database ready，LAN /api/session HTTP 200。11張資料表與本機config/教師憑證檔簽章一致；比較排除新增deleted_at、projection_options、student_text_enabled欄及sessions.last_seen時間，其餘原資料完全保留。驗證過程未輸出密碼、Cookie或Token。

## Decisions

1. 根活動deleted_at實作可復原刪除。以class_id根列鎖序列化trash、start、join與提交；owned鎖模式先鎖根再鎖輪次。回收列表限owner，教師一般路由、學生既有session／加入與公開projection檢查刪除狀態；Google專屬入口也拒絕。進行中或Google pending／unknown操作擋刪除，不撤銷Google授權、不刪遠端檔案。
2. Google DocsView設setParent('root')，不與setEnableDrives混用。官方API依據：https://developers.google.com/workspace/drive/picker/reference/picker.docsview.setparent 。UI提供my-drive連結並區分本機下載與Google輸出；不擴drive.file權限。
3. Parser僅在明確作答欄範圍收集普通字串／數字／boolean舊答案候選；公式與題目欄不納入。repair從不可變source重新解析並保留原question/part IDs，單一明確候選才填，重疊或不明留空。結果只是草稿，不寫source或活動plan。
4. validateMapping重新從source推導授權答案區，不相信客戶端existingAnswer、suggestedTarget或allowedTargets；舊答案需replaceExisting=true，並將同意寫入已確認plan。匯出仍只改勝出part的完成副本，無人勝出的格位保持原樣。普通空白格的舊plan結構不增加無意義false／undefined欄位，保留舊資料相容。
5. 公式或無安全候選不自動刪除／新增空白區；明確提示手動校正或取消該題。錯誤在映射控制旁顯示，避免只在頁頂出現。

## Migration and rollout

006只加deleted_at欄及索引，預設所有既有活動未刪除。應用版本必須在migrate後提供新API。測試驗證004→006重跑遷移保留source、submission、session及加密Google資料。服務更新前正常停止並備份原資料目錄，沿用原目錄／金鑰／port／目前LAN，不以測試資料替換。

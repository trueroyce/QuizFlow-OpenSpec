# Google 輸出資料夾位置連結

- 需求：讓教師能確認選取的輸出資料夾位置（FR-M02-01、FR-M07-04，Google 選檔／輸出流程）。
- 選取後，輸出位置顯示資料夾名稱與「在Google Drive開啟」連結，在新分頁開啟 Picker 回傳的同一 folder ID；ID 經 URL 編碼，連結使用 noopener noreferrer。
- 未選取時顯示「尚未選取（請按『選擇輸出資料夾』）」，不預設任何資料夾。
- 不新增 Google 權限、不變更匯入／匯出與共享設定、不寫入任何 Google 檔案。
- 驗證：tsc --noEmit、vite build、git diff --check 通過。使用既有依賴直接執行 build 的兩個命令；pnpm 包裝器曾因換分支的依賴狀態檢查要求互動式重裝而中止，未將該次中止記為 build 成功。
- 純介面連結修改，未新增重複實作的測試，未操作真實 Picker 或宣稱 Google 人工驗收通過。
- 在獨立副本完成；目前服務與原活動、資料庫、Google 授權及區網設定未變更，尚未套用本修正。

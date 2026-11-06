# Google Cloud設定檢查點｜2026-11-07

紀錄時間：2026-11-07T06:51:03+08:00。這是外部設定進度，不是GS-F01～08產品驗收。使用者已授權協助建立QuizFlow專用Cloud／OAuth設定；Google條款與資料政策接受仍分別等待當次確認。

- 專用Google Cloud專案「QuizFlow OpenSpec」已建立，未啟用計費或部署。
- Google Sheets API畫面已顯示「已啟用」及「停用API」按鈕。
- Drive API啟用操作已送出並進入服務metrics網址；其狀態文字核對待完成，不據此宣稱原生檔案授權已通過。
- Google Picker API停在啟用前：產品頁明示使用即代表接受Google APIs Terms of Service，尚未代為接受。[頁面證據](google-20261107-picker-terms.jpg)。
- Google Auth Platform的應用名稱／外部測試類型／聯絡資訊已填到最後一步；未勾使用者資料政策、未送出建立。[頁面證據](google-20261107-data-policy.jpg)。
- 尚無Web OAuth client、Picker API key或帳號refresh grant，本機google_clients仍0筆。原件／snapshot／completed未進行真實Google copy/write，GS-F01～08仍BLOCKED。

依官方[Picker web設定](https://developers.google.com/workspace/drive/picker/guides/web-picker)，API key的網站referrers除了本機網站，也須包括https://docs.google.com/*，否則官方iframe會回developer key invalid。已同步修正教師首頁及GOOGLE-SHEETS說明；OAuth JavaScript origins仍僅本機網站。型別檢查通過，屬設定提示修正，不新增一個照抄字串的測試，也不冒稱65項曾對這個新文字commit重跑。

既有65項固定版本證據仍以[原生整合回歸](GOOGLE-2026-11-07.md)為準。下一步在當次條款／政策確認後，完成API啟用、受限Picker key、Web OAuth localhost callback及測試帳號，最後帳號同意交由使用者，再做真正受控學習單驗收。

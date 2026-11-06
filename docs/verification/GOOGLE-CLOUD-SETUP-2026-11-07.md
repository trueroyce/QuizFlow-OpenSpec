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

## 當次同意後的設定完成檢查點

時間：2026-11-07T07:28:15+08:00；受檢視程式來源：`fc7a87131462baa987c2b8d554efa01689cb844e`。使用者已明確同意Picker的Google API條款及Auth Platform使用者資料政策，已依同意送出。專案API清單實際列出Google Drive API、Google Sheets API、Google Picker API三項。

已建立Web OAuth client「QuizFlow Local Web」；下載JSON機器核對project、兩個JavaScript origins（127.0.0.1:5173與:3000）及精確callback http://127.0.0.1:3000/api/google/callback，皆符合本機配置。原下載檔在Git外，檔案權限0600。Picker key「QuizFlow Picker Local」在建立前已限制為Picker API及三個referrers：http://127.0.0.1:5173/*、http://127.0.0.1:3000/*、https://docs.google.com/*；Cloud清單讀回顯示HTTP參照網址與1個API限制。

本機使用產品GoogleClientStore.save的既有驗證與加密流程保存配置，沒有使用助理connector憑證代替。明文Picker key的本次暫存檔已移除；OAuth JSON／secret／key／state／授權URL不進Git。Auth Platform維持外部測試模式，只加入專案擁有者一位測試使用者。

目前configured=true、connected=false；從Chrome真實教師工作台按「連結我的Google帳號」，Google已辨識QuizFlow OpenSpec與預期帳號，停在「這個應用程式未經Google驗證」的測試提示。最後決定與帳號同意交使用者，未代按繼續或最終grant；尚無產品refresh grant，不能宣稱GS-F01～08通過。[產品等待授權畫面](google-20261107-configured.jpg)。Google提示的含臨時授權URL截圖只在私密暫存，不提交。

實際authorization request固定僅drive.file，後端也要求返回scope精確相同；Auth Platform的獨立範圍宣告表尚未保存（清單輸入受瀏覽器翻譯側欄／操作工具干擾，未送出錯誤字串或加入其他scope）。後續仍須以使用者看到的權限頁與真實callback／返回scope驗證，並完成宣告清單；不把設定完成當帳號授權或原生輸出完成。

## 受控測試資料準備

透過已連接的Drive工具先建立獨立資料夾與兩份老師範例副本，metadata讀回確認MIME、父資料夾、shared=false。這是測試資料準備，並非QuizFlow產品OAuth／copy／write驗收；原始老師範例未寫入。

- [測試資料夾](https://drive.google.com/drive/folders/1Q7vwHZbvHckgGhcEuxiB06j591y5Nka6)，位於使用者指定的OpenSpec實作資料夾。
- [單題來源副本](https://docs.google.com/spreadsheets/d/1z_qRSK83rmxuoYtt-IrP_j6Dju8S76y3yG1HSMKseSU/edit?usp=drivesdk)。
- [題組來源副本](https://docs.google.com/spreadsheets/d/1ySehmxoN7vUTF-B8Oj6UMAiJibrKOEQOYVNyuLeHNYA/edit?usp=drivesdk)。
- [完成版輸出資料夾](https://drive.google.com/drive/folders/1XPwfYxbQmAKPxi163hYBLkuqqYih_lZX)。

使用者完成帳號授權後，從產品Picker明確選取上述來源／輸出資料夾，再做snapshot→動態mapping→真實兩組winner→completed與讀回。現階段沒有建立產品snapshot／completed，也沒有寫入真實Google答案。

## 後續帳號授權與真實驗收已執行

使用者本人完成Google提示與最終grant後，callback精確drive.file驗證通過，connected=true。產品Picker已明確選取兩份來源與輸出資料夾，真實snapshot／completed及答案寫入讀回已成功。上方connected=false及未寫入敘述是前一檢查點的歷史狀態；最新結果見[真實驗收](GOOGLE-LIVE-2026-11-07.md)。獨立scope宣告表仍待補，未擴大scope、發布OAuth應用或更改共享。

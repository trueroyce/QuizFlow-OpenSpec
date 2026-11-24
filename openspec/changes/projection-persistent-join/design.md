# Design

抽出ProjectionJoin，同時在WAITING／ACTIVE的header呈現。使用同一snapshot中的code、joinUrl、qr與reason，不另外呼叫會帶組別密碼的join-info。無LAN時顯示碼與原因；結束時移除入口。投影設定選單切換題目或換輪仍不影響入口。

桌面header sticky，QR132px、碼30px、連結可換行，下方三／二／一欄題目原寬不變；650px以下header改static上下排列、QR112px，避免窄螢幕被固定橫幅擋住。畫面合成活動驗證六題完整題文與QR同時可讀。既有API已每階段傳回同一班級碼／連結，無須後端或DB改動；部署只同步前端檔，Vite重新載入後生效，不需停止服務。

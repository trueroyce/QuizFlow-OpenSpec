# Design

現行已部署feat/automatic-google-output為起點；遠端main 940aafa含其他組員原表寫回變更，本次獨立修復不合併或覆蓋該工作。

Config新增lanAuto（QF_LAN_AUTO僅0/1）。startAdaptiveLan包裝既有proxy；未啟用仍走固定入口。候選只採RFC1918、非internal IPv4，排除loopback／VPN／bridge／虛擬介面。先維持已選介面；否則僅在唯一候選時採用，多介面不盲猜。

refresh序列化；撤銷舊QR來源後關閉舊listener，bind成功才以同一Config reference公布新joinBaseUrl／lanHost，既有Origin檢查隨之更新。無候選或bind失敗則無QR且稍後再試，不中止本機服務。close先停止timer並等待進行中的bind，完成後關閉而不重新公布。

JoinCard每3秒向localhost來源讀新連結，依activityId標記資料、卸載忽略遲到回覆，避免舊活動QR短暫殘留。Projection既有1秒輪詢取得新URL。教師需以127.0.0.1開啟；若教師本身用舊LAN IP，頁面已斷線無法取得更新。手機須重掃新QR，新IP是不同瀏覽器origin，必要時重新輸入原組別密碼；不能承諾舊截圖仍可連或自動搬移Cookie。

新啟動手機連線.command沿用原launch.mjs的runtime/data設定與連接埠檢查，不殺不明程序、不選新資料目錄。兩網路皆須允許裝置互連；本修復不變更防火牆、路由器或VPN。

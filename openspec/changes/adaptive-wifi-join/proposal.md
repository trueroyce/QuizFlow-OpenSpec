## Why
使用者多次換Wi-Fi後QR失效。既有QF_JOIN_BASE_URL在程序啟動時凍結、LAN listener仍綁舊IP；建立新活動不會更新服務位址。

## What Changes
新增明確啟用的手機連線模式QF_LAN_AUTO=1與Mac啟動器。每2秒讀取可用實體區網IPv4，切換時僅關閉舊proxy並建立新proxy；成功監聽後才更新QR來源與Origin。教師QR卡每3秒更新，投影沿用現有輪詢。

## Capabilities
### Modified Capabilities
- `activity-sync`: QF-B03／FR-M04-03～04的換網路恢復與可達加入網址。

## Impact
不重啟DB、API或本機Web，不改活動、答案、授權與資料目錄。只在明確選手機模式時追蹤私有實體介面；預設固定或不公開模式不改。

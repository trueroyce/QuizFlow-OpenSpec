# Google Sheets URL 匯入（共同 P1）

## Purpose

提供教師直接用受支援 Google Sheets 網址取得來源快照的共同延伸目標，沿用同一套動態解析、映射確認與原件保護，不以網址抓取成功冒充已滿足課程對線上寫回的認定。

## ADDED Requirements

### Requirement: OS-P1-URL 受授權的 Sheets 來源快照

系統 SHALL 在共同 P1 啟用時接受受支援 Google Sheets URL，僅在資料確實可讀時取得來源快照並進入同一映射流程；無效、未授權或失敗不得宣稱匯入成功。此為v1.3 §1、§5的共同P1目標，不重編47條FR。

#### Scenario: QF-P1-URL01 可讀表格
- **GIVEN** 教師提供受支援且可讀的Google Sheets URL
- **WHEN** 系統取得來源
- **THEN** 保存來源與取得時間、確認題號和映射；ACTIVE後來源改動不改本活動快照。

#### Scenario: QF-P1-URL02 無權限或服務失敗
- **GIVEN** 私有表格未授權，或來源回覆403、404、429、逾時
- **WHEN** 教師嘗試匯入
- **THEN** 顯示對應可理解錯誤，沒有假題目／空表成功，不擅自公開或擴大權限。

#### Scenario: QF-P1-URL03 非允許網址
- **GIVEN** 使用者輸入非Sheets網址、file網址、私網位置或轉址逃逸
- **WHEN** 系統驗證來源
- **THEN** 拒絕而不存取任意伺服器或本機資源。

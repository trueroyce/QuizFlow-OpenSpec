## ADDED Requirements

### Requirement: FR-M02-RECOVERY 答案格安全自動修復
系統 SHALL 在FR-M02-03～07的映射核對提供安全候選與續作指引，保留FR-M07-04的完成副本邊界。

#### Scenario: 普通舊答案
- **GIVEN** 明確作答欄內有111等舊答案
- **WHEN** 教師按自動修復並核對及勾選只在完成副本覆寫
- **THEN** 系統填入不重疊的明確格位並保留question/part IDs，確認才保存映射；Google原件與來源快照不變，學生不取得舊答案，只有勝出答案寫入完成副本。

#### Scenario: 無法安全修復
- **GIVEN** 公式、題目文字、重疊或不明答案欄
- **WHEN** 自動修復或偽造格位／同意請求
- **THEN** 不覆寫或清空來源，留下可理解的錯誤，指引校正或排除此題；伺服器重新核對來源，開賽後禁止修復。

### Requirement: FR-M02-OUTPUT 輸出資料夾可定位
系統 SHALL 明確區分Google雲端資料夾與瀏覽器本機下載位置。

#### Scenario: 從主資料夾選取
- **GIVEN** 教師選取Google輸出位置
- **WHEN** Google Picker開啟
- **THEN** 從root主層選資料夾並提供我的雲端硬碟連結、選取後的資料夾連結；不把各層資料夾攤平、不宣稱可選Mac本機路徑，不擴張Google權限。

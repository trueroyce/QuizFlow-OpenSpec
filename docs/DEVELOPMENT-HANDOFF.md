# 後續開發交接

這份內容供團隊在**另行決定開始實作**後交給自己的開發代理；本包不授權現在寫程式、建立repo或發送外部資料。

## 可用的起始工作指示

以QuizFlow OpenSpec文件包為輸入，先閱讀README、common/CURRENT-FRD.md v1.3含§15–16、spec.md、proposal、design、tasks及quality/ACCEPTANCE。保留全部47 FR、DEC-001～010和共同P1；本組獨立實作，與Spec Kit使用者可見功能一致。

先檢查目前repo狀況、工具版本與已有程式，不覆蓋使用者修改。完成依賴與支援格式spike、確認共同限制；外部EXT-01/02與時區/表單未決不得自行關閉。不要把設計提案說成老師規定。

以tasks每個切片連同測試、文件與證據實作。先建立真後端角色權限、不可變來源與mapping，再做server交易順位；提交與結束共用可序列化順序。學生賽中資料不含他組進度或全域counter。全部題同開、同組同題首次有效答案不可覆寫，其他組仍可提交。

動態讀工作簿，保存來源表與合法merge主格mapping，人工校正／確認後凍結。只在副本填winner原答案，保持原件及非目標內容，文字不執行為formula/HTML。無題組完整答案不能部分接受。先查server再處理丟失回覆，不在ENDED補進離線答案。

真DB獨立連線測barrier競態／end兩先後／rollback；真browser contexts測teacher+A1/A2+B1和權限直接API；工作簿做語意diff與人工檢視。每項結果寫實際PASS/FAIL/BLOCKED/NOT_RUN、commit及證據，不虛構通過或PR歷程。

任何新權限、對外寄送、GitHub發布或線上原表寫回按使用者明確指示與安全要求處理。遇阻擋說明已完成、具體失敗、需要什麼；不要以文件完成代替產品驗收。

## 先做而非先美化

1. 單題真工作簿讀寫保真與未知變體mapping。
2. 真授權與同組唯一提交／end barrier。
3. 角色最小DTO、斷線／回覆遺失復原。
4. 教師＋至少兩組完整P0流程及原題回填。
5. 相同共同P1、人工驗證、文件／影片一致。

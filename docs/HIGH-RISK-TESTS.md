# 可重現高風險測試設計

**以下是完整驗收設計；部分分支已測，完整狀態以 ledger 為準。** 本文件是可交給測試者照做的案例，不是對產品的通過宣稱。將每次執行環境、seed、commit、fixture hash、實際結果寫入 `docs/evidence/test-results.csv`。競態必須用真資料庫的獨立連線，不能用單執行緒 mock 代替；timeout不等於已拒絕。

共同起始資料：全新活動、教師owner、A1/A2同組及B1，已確認動態映射。每輪重置成**新的活動**，不以刪除已接受答案模擬重試。測試注入點只存在測試環境，不能成為正式公開API。

## QF-H01｜同組兩裝置競態

對應 QF-M03-04、QF-M01-03；P0。

1. 兩個獨立瀏覽器／API session A1/A2，q1未答。payload分別 `甲-<round>` 與 `乙-<round>`，requestId不同。
2. 用barrier同時釋放兩請求至兩個DB connection，不依靠「人同時點」估計。
3. 重複100輪；交替控制A1/A2較早到達transaction lock，再做隨機延遲。
4. 另測同payload同requestId重送、同payload不同requestId、不同payload重用requestId。

Oracle：在兩請求有效且服務無故障的每輪，組別q1恰好一筆submission、一組完整answers、rank=1；一筆接受，另一筆既有已提交或明確重送拒絕；原rawText不覆寫。若注入失敗可零筆但絕不能兩筆。保存回應、DB查詢、event序列；不要要求A1固定勝出。

## QF-H02｜多組順位與裝置時鐘

對應 QF-M03-05、QF-M07-01；P0。

建立20組，各一名成員。把客戶端時間分別偏移±1日（或送入偽造client timestamp），同時答q1，另讓兩組答q2。第一名成立後再送最後一個有效組。重複50輪，記server acceptedEventSeq。

Oracle：q1 rank恰為1..20且rank1唯一，q2獨立排序；先有第一名不拒絕後續組。rank與權威有效序列一致，無效／空白請求不占rank。不要用client send time或牆鐘來斷言公平。若網路延遲不同，勝出組可不同但不變量不變。

## QF-H03｜提交先取得鎖，結束後序

對應 QF-M03-07、QF-M04-05；P0。

connection S在ACTIVE活動row持鎖，檢查完整答案後暫停；connection E發結束並確認它等候；釋放S讓commit，再讓E commit。保存lock wait與提交/結束event。ENDED後由舊ACTIVE畫面再次發另一組答案。

Oracle：S的提交存在，acceptedEventSeq < endEventSeq，E後state=ENDED；舊畫面新答被拒，提交總數不再增加。若只看到最後ENDED而沒查提交與事件順序，不算完成。

## QF-H04｜結束先取得鎖及rollback

對應 QF-M03-07、QF-M04-05；P0。

E先持活動row鎖並將結束待commit，S發提交等待；E commit後讓S繼續。另做S持鎖後故障rollback，再讓E結束的分支。重複結束並試圖重新開始。

Oracle：前分支S拒絕ENDED且無有效序號；rollback分支無半筆submission/answers及不占rank。只有一個end event；重複結束冪等，重新開始拒絕。請求入口先後不凌駕commit序列。

## QF-H05｜已接受但回覆丟失

對應 QF-M04-03/04、QF-M01-06；P0。

代理或測試攔截層在server commit後丟棄成功回應，讓A1看到timeout；不取消已commit交易。A1畫面顯示未知，重連時先查本組snapshot。分別於ACTIVE與ENDED再重送；再測server未commit即中斷的分支。

Oracle：已commit分支查得原答案，只有一筆submission/rank，無新成功動畫誤導；未commit分支查無資料才允許ACTIVE修正重送。ENDED無論舊queue或未知都不可新增。保存網路trace、畫面、DB結果，不能只看HTTP逾時。

## QF-H06｜題組原子性與不拼答案

對應 QF-M03-03、QF-S03；P1。

q1有s1/s2。A送缺s2、空白s2、未知s3、重複key、其他題subquestionId；再送合法二小題，測試環境於插入第二答案前注入交易錯誤；最後正常重送。B用另一組全文提交。

Oracle：全部非法／故障分支無submission與部分答案、不占rank；成功分支每筆包含恰好s1/s2。winner全部答案來自同一submission，不把A的s1和B的s2混搭；題組只占一個rank，參與／勝出數只算一題。

## QF-H07｜權限矩陣直接API

對應 QF-M01-03/04、QF-M05-05、QF-S09；P0。

對未登入、A1、B1、其他活動teacher、正確owner逐一呼叫：start、end、修改mapping、讀group credentials、讀完整submissions、workbook/CSV下載。再以A token帶B groupId、跨活動questionId、偽造role、複用teacher路徑；檢查GET和POST兩類端點。加入cookie跨來源請求的Origin/CSRF失敗情境。

Oracle：未獲適當角色與owner授權者全部拒絕且DB／檔案無副作用；學生不能讀秘密或全組資料；正確owner正常可用。每個端點留狀態碼、經去敏的回應及操作前後資料摘要。畫面隱藏按鈕不算權限證據。

## QF-H08｜賽中資料非干涉

對應 QF-M06-04、QF-M04-02、QF-M07-02；P0。

A1在WAITING／ACTIVE取得snapshot與所有學生可呼叫的路徑回應。僅讓B組提交，不讓A改變；再讀A snapshot、response headers、ETag、輪詢消息、cache內容。另讓A2提交以確認A1能收到**本組**更新。製造讀取時ACTIVE→ENDED切換。

Oracle：B提交前後A的業務可見payload與scoped ETag保持一致；不得含B答案、數量、進度、名次、全域event序號或全域版本。允許request correlation id等不由B活動決定的metadata不同，不能把真洩漏排除。只有在一致snapshot的phase為ENDED後才回他組結果，禁止ACTIVE envelope攜帶結束資料。

## QF-H09｜秘密保護與加入錯誤

對應 QF-M01-05/08；P0。

建立兩組，取得教師授權的join資訊後，搜尋學生回應、bundle、devtools、本機應用日誌、提交文件及待公開影片是否含這些真值、session或key。測錯碼、錯密碼、服務失敗與共同暫定rate limit邊界：同（活動碼、組別、來源）rolling60秒第9/10/11次失敗，以及第10次門檻後59/60秒；不同組別鍵不互相影響。正式數值未核定前保留BLOCKED，不先標通過。

Oracle：真秘密只出現在已授權教師分發介面及必要驗證流程，不進repo／日誌／他組畫面；錯誤訊息不揭露存在性或密碼。限制須可恢復，不永久鎖全班；暫時服務錯誤不可被錯認已加入。測試證據先去敏，勿為證明安全反而提交秘密。

## QF-H10｜未見過版面而非固定座標

對應 QF-M02-02/03/05；P0，題組分支P1。

由非解析器開發者準備官方單題變體：插入3列、移動答案欄2欄、工作表改名、改題目排列但保留題號語意；不要把這些fixture座標寫入通用程式。另給未預告不同題數且含明確標記的受支援表。QA先以人工寫出expected map，封存hash，再交app解析與校正。

Oracle：題數來自內容，最終map與人工oracle一致；無法確定時明確警告並可校正，未確認前無法開賽。完成版寫到新位置，舊官方位置不被觸碰。只測原樣本6題不算通用解析證據。

## QF-H11｜多sheet重複題號與合併格

對應 QF-M02-04、QF-S05/06；P0。

fixture包含Sheet甲與Sheet乙同一顯示題號，答案區一個合併範圍。先把兩個題目映射到同範圍內不同子格，再改成兩個合法不重疊目標；更名sheet後重新匯入。

Oracle：識別來源歧義並要求選定，不默認第一張表。canonicalization將合併區內所有位置視作左上主格，同區雙mapping衝突。合法匯出只寫正確sheet主格，合併範圍不被拆散。保留完整mapping及sheet metadata證據。

## QF-H12｜危險與不完整映射

對應 QF-M02-06、QF-S07；P0。

透過UI及直接API分別製造missing target、out-of-range、sheet不存在、題目文字格、公式格、重疊merge、未知subquestionId、隱藏的非答案資料。逐一確認／開始，再修正成合法map。

Oracle：每種錯誤均明確指出位置/原因；活動仍WAITING，無可用確認版本。人工校正不等於授權覆蓋任何文字/公式。修正後可確認；若不支援某布局，限制必須事先顯示，不靜默降級匯出。

## QF-H13｜mapping凍結與來源一致

對應 QF-M02-07；P0。

確認V1後與start同時送修改mapping；用兩連線控制兩種先後。ACTIVE後上傳新檔、修改V1、偽造mappingVersion與sourceId。ENDED匯出時檢查使用版本。

Oracle：修改先成功必須令舊確認失效，start不能以過期V1直接成功；start先成功則所有後續修改拒絕。所有已接受提交和匯出綁定同一確認版本及來源hash，無一半題使用V1另一半V2。

## QF-H14｜完成版語意diff及原件保護

對應 QF-M02-09、QF-M07-04；P0。

fixture含文字、公式、格式、合併區、列寬行高、列印設定與未答題。先記原件SHA-256及人工expected target list。結束後匯出兩次，用獨立讀取工具比較每張sheet的值／formula／merge／必要style，再用Excel或Google Sheets人工開啟。

Oracle：原件bytes hash不變；僅有有效winner對應target值變動，非目標值/公式與必要格式保留；未答格原樣。兩次完成版語意一致，不要求zip timestamp相同。若支援外物件不足，事前明示或阻擋；不得用空白新表摘要通過。TA接受此流程仍另待EXT-01/02。

## QF-H15｜匯入失敗與檔案界線

對應 QF-M02-10、QF-S10；P0。

安全、受控fixture：毀損zip、錯副檔名、加密檔、未支援巨集、無題號、10MiB邊界內/外、50MiB展開邊界內/外、超50題/100格。以小型測試模擬解壓限制，不在開發機製造無限壓縮炸彈。

Oracle：超限或不支援者中止且釋放暫存資源；未建立可確認的假map、不影響已完成其他活動；大小檢查不只相信客戶端header。顯示具體可理解錯誤；允許合法邊界內檔正常走校正。

## QF-H16｜匯出中途失敗

對應 QF-M02-10、QF-M07-04；P0。

在隔離測試環境模擬source缺失、source hash不符、mapping缺失、工作檔寫入權限失敗、磁碟滿與重新開檔驗證失敗。每次保留資料庫最終結果，修復環境後重試。

Oracle：不提供宣稱成功的破損檔案，不換另一份source猜格位；原件和有效提交不改。修復後同結果可再次正確匯出；失敗暫存檔不被誤列為完成版。

## QF-H17｜公式、HTML與CSV文字安全

對應 QF-S08、QF-M07-04/05；P0工作簿/UI，P1 CSV。

答案集合包含 `=1+1`、`+1`、`-1`、`@SUM(A1:A2)`、前導tab/空格後的`=1+1`、HTML腳本標記、逗號、雙引號、多行中文及emoji。完成有效提交後在結果頁、xlsx與CSV逐一檢視。

Oracle：UI以文字顯示、無HTML執行；xlsx target是字串而非formula；CSV解碼及安全前綴規則有文件、開啟試算表不執行公式。從安全表示還原後與已接受rawText一致，不默默刪除字元。非目標既有公式保持原樣。

## QF-H18｜重啟與工作階段邊界

對應 QF-M01-06/07、QF-M04-04、QF-S04/10；P0。

建立已確認mapping和一筆有效提交，正常停止API／DB並重新啟動，使用未過期session重連。另以可控制時鐘測idle8h、max24h之前與之後（核定後執行）。ENDED後測既有有效session及新訪客。

新增QF-M01-07／QF-S04的join/end競態分支：先在鎖外完成正確密碼hash驗證，再用兩個獨立DB connection及barrier控制兩種順序。（A）join先取得Activity鎖並commit新session，end再commit；（B）hash驗證已過但end先取得相同鎖並commit，join之後才取得鎖。記錄MemberSession操作前後列數與事件／commit順序。

join/end oracle：（A）只有在join commit後核發cookie，該既有成員於ENDED可看結果但不能新增答案；（B）join重查ENDED後拒絕，無新session或cookie。不能以hash成功、舊ACTIVE讀值或前端到達時間當作已建立身分。

Oracle：DB／來源／映射／答案均保留，已提交不可重新搶；未過期成員恢復，過期者清楚拒絕。ACTIVE可重新驗證同組而不重置提交；ENDED不能透過重驗證創建新作答身份。來源若遺失須明確報錯，不編造完成版。

## QF-H19｜摘要不混淆答對率

對應 QF-M07-06、QF-S03；P1。

q1由A第一B第二，q2由B第一A第二，q3僅A有效，q4無人有效；其中q1為兩小題題組。另有B空白拒絕與A重送。

Oracle：A勝出2題、有效參與3題；B勝出1題、有效參與2題。q1不按兩小題重算，無效/重送不計；無任何答對率或答案正確性推論。

## QF-H20｜手機與動畫不阻擋

對應 QF-M06-05、QF-M07-07；P0結果可讀，P1動畫。

在360px寬viewport與鍵盤／減少動態設定走加入、完整性錯誤、有效送出、結果。動畫播放中按略過與匯出，另關閉動畫直接讀結果。

Oracle：label、錯誤、長答案可讀，焦點可操作，不以顏色為唯一狀態；ENDED結果立即可讀。略過不改winner，匯出不等待動畫結束，P1失效不阻斷P0。保存實際畫面與人工檢查紀錄。

## 固定測試資料與測量紀律

- [FIXTURES](FIXTURES.md)列出來源與fixture製作契約；座標只可存在fixture oracle，不放通用解析器。
- 100輪／50輪是工程測試提案，不是數學證明或老師原定數量；任何失敗都需追查，不能只報平均成功率。
- 同步量測至少100次狀態變更，記每個觀察端從commit到正確顯示的延遲與p95；拒絕把單次錄影延遲當SLO證據。
- 所有秘密與私人資料在證據公開前去敏；保留足以重現的測試fixture和合成答案。

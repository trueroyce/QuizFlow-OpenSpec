# API與可見資料契約｜本機實作

API路徑是本組實作提案，不是兩組必須同名的共同介面。共同要求是身份、狀態、有效性、順位與錯誤業務結果一致。下列本機端點已實作（原生 Sheets 區段除外），未提供獨立 OpenAPI 文件；自動測試不代表所有權限矩陣已驗收。

## 路由與權限

| 提案路徑／方法 | 身份 | 前置／可見資料 | 失敗與不變量 |
|---|---|---|---|
| POST /api/teacher/session | 獨立teacher啟動憑證 | 核發管理session，不接受group password | 未授權不建立owner；rate limit；不回秘密 |
| POST /api/activities | teacher | groupCount，原子建立WAITING及N組 | 數值超限422；未授權401；零部分建立 |
| GET /api/activities/:id/join-info | 同活動teacher owner | 活動碼、各組名稱及供分發密碼 | student/其他owner403，不快取秘密 |
| POST /api/member/session | 訪客提供活動碼＋組密碼 | WAITING或ACTIVE；核發activity/group綁定session | JOIN_INVALID通用錯誤；ENDED409不新建 |
| GET /api/activities/:id/snapshot | 有效teacher/member | 角色及phase限定DTO；同一一致讀取snapshot | 跨活動拒絕，不因錯誤回應洩漏他組 |
| POST /api/activities/:id/source | owner，WAITING | .xlsx不可變來源快照及解析草案 | 損毀/超限/不支援明確拒絕，不假成功 |
| POST /api/activities/:id/source-url | owner，WAITING，P1 | allowlist Sheets來源，成功後同解析流程 | 權限不足、429、timeout明示；不抓任意URL |
| PUT /api/activities/:id/mapping-draft | owner，WAITING | 原題ID/子題ID與sheet/target，變更使舊確認失效 | 非法／重疊422；phase衝突409；不改原件 |
| POST /api/activities/:id/mapping-confirm | owner，WAITING | 檢查完整、合法、無衝突，保存immutable version | 缺漏拒絕；與start/edit同Activity鎖序列 |
| POST /api/activities/:id/start | owner | WAITING、至少1題及完整確認mapping | 無效門檻拒絕；ENDED不能重開 |
| POST /api/activities/:id/questions/:qid/submissions | 成員session | ACTIVE，body僅requestId＋answers[subId]=rawText | 身份推導group，拒絕跨組欄位；既有首答不覆寫 |
| POST /api/activities/:id/end | owner | ACTIVE；client二次確認後，server同鎖序列 | 重複ENDED返回既有狀態；不重開 |
| GET /api/activities/:id/results | owner或ENDED有效member | owner可完整紀錄；member只ENDED他組資料 | pre-END member403，禁止預載全組資料 |
| GET /api/activities/:id/export/workbook | owner，ENDED | 最終結果＋confirmedMapping＋原件快照 | 不符合phase/來源/保真驗證拒絕；原生Google來源回422 GOOGLE_NATIVE_EXPORT，使用export/sheets，不送解析中介Excel |
| GET /api/activities/:id/export/csv | owner，ENDED，P1 | 全部有效提交每小題一列，文字安全處理 | 必須與結果一致，不提供學生直接匯出特權 |

## 提交語意

合法輸入：requestId為可重用於同一意圖的opaque識別；answers key集合恰好等於該題的subquestion IDs，各value為字串且符合共同長度／trim規則。不接受客户端groupId、rank、winner、acceptedAt、role或mappingVersion覆寫伺服器事實。

成功回應可含 `status: accepted`、questionId、本組已接受rawText及activity phase。**ACTIVE學生回應不含rank、winner、acceptedEventSeq、全域eventCounter或任何其他組資料**。已接受後重送以 `already_submitted` 回既有本組狀態或409皆可，這兩種技術選擇不改共同業務結果；本組提案固定200既有狀態，便於回覆遺失復原。相同requestId不同payload可以409 REQUEST_REUSED，無覆寫。

重送時先驗身份和題目歸屬再查既有紀錄，不能靠猜ID取得他人答案。伺服器僅在commit後回accepted；任何exception/timeout不回假成功。rank與winner到ENDED才進學生結果DTO。

## 狀態與資料形狀

- MemberPrepared／MemberActive：phase、活動展示名稱、所有題號／子題metadata、本組各題accepted與自身answers。沒有全組進度或排名。
- TeacherMonitoring：phase、所有合法組別展示名稱、每題有效提交數、所有有效answers及rank、owner專用join資訊另端點取得。
- MemberEnded／TeacherEnded：同一最終每題結果，包含無winner題、各有效組別、答案、rank；teacher另外可取得稽核歷程與檔案匯出。
- Error：固定code、可理解message、可安全顯示field errors、request correlation；不包含SQL、stack、cookie、密碼或他組資料。

## 錯誤與HTTP建議

401未驗證／過期；403角色或owner不符；404不存在或不欲暴露的跨活動資源；409階段／已使用request衝突；422輸入／映射不合法；413實際大小超限；429核定限流；503暫時服務失敗。對加入流程不可利用不同狀態碼透露活動碼是否存在；無效活動與錯密碼採同一JOIN_INVALID回應類型。用 `Retry-After` 時不得夾帶秘密。

任何錯誤都不應建立部分有效提交。涉及來源／mapping錯誤應保持原活動可診斷，不刪除已提交資料。「全部HTTP200但JSON失敗」不可被UI當成功；前後端共同遵守明確status語意。

## 一致性與保密檢查

寫入同活動state／mapping／submission及新member session皆按同一Activity lock序列。加入先在鎖外驗密碼，入鎖後再查phase／group／密碼版本，僅WAITING或ACTIVE可insert session並commit後核發cookie；end先commit時不得建立新身分。快照以同一DB讀取snapshot判定phase和資料scope。Cache-Control採private/no-store；跨身份快取key禁止共用。若用ETag，只雜湊該身份當下可見payload。輪詢不傳全域revision，否則他組作答會形成側漏。

權限／DTO／反偽造欄位／錯誤code都要有contract tests；路由與 DTO 由 tests/product.test.ts 驗證主要分支，其餘分支依 ledger 保留待測。

## 原生Sheets完成版操作契約（本機已實作，真實Google驗收待做）

POST /api/activities/:id/export/sheets（teacher owner、ENDED）建立／驗證完成版；GET /api/activities/:id/google-operations 只讀本機操作紀錄，POST /api/activities/:id/google-operations/:operation/recheck 明確觸發外部查證。POST /api/activities/:id/source-google 接收 fileId、folderId、requestId，建立整本來源快照再走動態解析／確認。外部copy/write不放在Activity DB交易鎖內。原生流程仍須真實Google授權及GS驗收，不宣稱部署完成。

操作綁定activity、confirmedMappingVersion、snapshotId/fingerprint及最終結果版本。input不接受任意寫入spreadsheetId或A1覆寫已確認mapping；originalId/snapshotId一律不可當答案write目標。從凍結snapshot copy completedId，再核對metadata、tab identity及merge主格，僅RAW/stringValue及最小field mask寫合法目標，讀回保真後才回verified和成功連結。

輸出狀態pending／verified／failed／unknown；copy/write不保證跨API原子。逾時先查已知操作及副本實際狀態再重試，unknown不假成功、不重複建立可見成功輸出，無法查證交人工。權限不足、scope不適用或撤銷明示，不能要求公開原表。新增OAuth/持續存取需當次授權；現有助理connector不能替代產品身分。完整oracle與GS-F01～08見[共同附錄](../common/SHEETS-FEASIBILITY.md)。

來源指紋包含所有答案目標格原值／型別／公式；expected_write_set E由winner與凍結mapping推導，實際written_cells W必須等於E；完成版diff只允許W內實際寫入winner cells的userEnteredValue等於預期字串，其他格（含未作答目標）及格式皆與snapshot比對。runtime機器讀回通過才verified，GS-F04／08另留人工驗收證據，不把人工看表強制成每次匯出的同步gate。

## 本機實作補充

- `GET /api/session` 取得目前角色，`POST /api/logout` 登出；`GET /api/activities` 僅列自己的活動。
- `GET /api/join-groups?code=...` 只供選組名稱，不回密碼或提交資訊。
- `POST /api/activities/:id/example` 的 kind 為 single／grouped，走相同解析／確認流程。
- member snapshot／results 使用 `?view=member`，僅讀 member cookie；預設要求 teacher cookie，避免同 hostname 的教師／學生角色混用。
- mutation 需要受支援 loopback Origin；各組測試網址使用畫面提供的 localhost 子網域。
- source-url 只接受 Google Sheets ID／網址，固定下載端點與限定 redirect hosts、大小／逾時；僅公開來源 `.xlsx` fallback，不含 OAuth 或原生完成版。
- `X-QuizFlow-Verified: true` 代表機器已核對 .xlsx 目標文字／非目標保真，仍不代表人工 Sheets／Excel 開啟驗收。

## 進階回歸補強（2026-11-07）

匯入 source／example／source-url 在解析body、讀檔或外部下載之前先驗證teacher owner，拒絕其他活動教師的請求。HTTP回覆內容截斷／無法解析亦視為UNKNOWN，不能因已收到HTTP200就顯示已接受；學生重新同步後以own首答決定「已保存」或「尚未收到，請確認後再送」，不自動離線排隊。學生入口沿用目前網站埠，支援QF_WEB_PORT及編譯版API埠。共同限制仍PROPOSED，測試草案值不等於兩組核定。

## Google教師連結

GET /api/google/status 只回configured／connected、scope與本機callback／origins；POST /api/google/config 接收網頁OAuth JSON、Picker API key、專案編號，加密本機保存，更新會清除舊連結。POST /api/google/connect 產生10分鐘、綁教師session與當次client設定的單次state／PKCE；GET /api/google/callback 驗證Lax HttpOnly state cookie與有效教師session，再換token、固定跳回本機教師首頁。教師Strict cookie不依賴跨站callback傳送。斷線或改設定會取消進行中的授權，舊refresh不可復活連結。

POST /api/google/picker 僅owner教師可取短期access token供官方Picker；不放URL／localStorage。POST /api/google/disconnect 只刪本機refresh credentials與取消未完流程，不冒稱已向Google撤銷grant。範圍僅drive.file；不使用聊天助理connector憑證。所有POST沿用Origin與teacher驗證，來源／輸出另驗activity owner；學生DTO不帶Google檔案資料。

原生操作HTTP200表示有可查證的操作紀錄，UI必須看status；只有verified回url。pending／unknown阻止來源確認與開賽；failed snapshot可重新選取來源建立新意圖。外部copy逾時後以operation appProperties查已存在副本，零個或多個結果均保持unknown，不再盲copy。GET有有限退避；copy/write不盲目自動重送。資料夾須可新增且可檢查非公開權限，沿用其共享，不新建共享。

## 2026-11-17九項增量（相衝突舊敘述由此取代）

每輪仍WAITING→ACTIVE→ENDED。speed結束即公布；correctness結束後等待判定，正式公布後才提供member results及所有正式下載。教師路由id為round id；member的id仍為class根，輪次開始才更新可見內容。

|API|權限／語意|
|---|---|
|PUT activities/:id/settings|teacher；WAITING，body mode speed/correctness、showText boolean；Google來源不能啟用題文。|
|GET activities/:id/rounds|teacher；同班歷史輪次與草稿列表。|
|POST activities/:id/next-round|teacher；ENDED且published，保留根碼／組別／session；重複請求回既有WAITING草稿id。|
|PUT activities/:id/judgement|teacher；correctness且ENDED未公布，body submissionId/partId/correct，逐小題，不改原rank。|
|POST activities/:id/publish|teacher；所有小題結果可確定才原子保存winner，重複安全；後續改判409。|
|GET activities/:id/join-link|teacher；可達LAN設定才有僅code的URL及本機QR，未設為null+原因。|
|GET activities/:class/projection|獨立public安全DTO，無管理憑證／組密碼／未公開答案。results=true只有published後才允許；UI必須手動切換。|

POST submissions新增roundId；首輪可省略為相容舊客戶端，第二輪起省略或舊輪409 ROUND_STALE；qid須屬目前released輪。member輪次備課時保持舊結果，不跟隨尚未開始草稿。CSV第1～7欄保留，第8欄判定為對／錯／未判定／不適用；每小題一列，不把列數當有效提交筆數。

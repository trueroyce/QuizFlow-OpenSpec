# QuizFlow｜OpenSpec 技術設計

**本機 .xlsx 產品路徑已實作；原生 Sheets 與全套驗收尚未完成。** 來源：CURRENT-FRD v1.3 §§1–16，已核准 DEC-001～010；下列 OS-D 編號僅是本組設計選擇，不冒充業務 DEC。

## Context

產品動機與範圍見 proposal。設計最大風險是：把學生裝置時間誤當公平順序、單純前端鎖按鈕、賽中回傳全組資料、用固定座標回填，以及匯出時破壞來源。課程允許 localhost 模擬但仍要真實權限與交易。沒有既有產品或 migration 權益可繼承。

## Goals / Non-Goals

- 將同組唯一提交、逐題唯一順位及提交／結束順序變成可測不變量。
- 讓工作簿輸入、教師確認映射及結果輸出可逐格追溯。
- 用少量元件達成可重現本機環境，保留跨重啟資料，避免為 Demo 引入分散式一致性。
- 不解決全球公平延遲、多區部署、數千組同時搶答或自動判分；不要求 Spec Kit 使用同一個 stack。

## Technical Approach

### OS-D01：單服務＋交易資料庫

提案：React＋TypeScript UI；Node.js LTS＋TypeScript／Fastify API；PostgreSQL；ExcelJS 工作簿 adapter。使用單 API 服務和資料庫，不使用 Redis 分散式鎖或記憶體排行榜。版本在實作起點驗證相容、鎖定並記錄；實際精確版本見 package.json／lockfile。輸入以程式內驗證與欄位白名單約束，輸出由 scoped DTO 建構，不將使用者資料編譯成 schema。[官方文件](https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/)

替代：純前端 localStorage 無法保證多工作階段原子性；SQLite 可符合小規模需求，但本組選 PostgreSQL row lock，便於明確演示跨請求競態。代價是本機須啟動 DB，README 必須提供可重現命令與資料保留位置。

元件：UI → Auth／Activity API → Domain services → repositories；WorkbookAdapter 僅接收不可變來源＋確認映射＋最終答案。任何讀取回應由 teacher/member/result DTO 個別建構，不 serialize 整個 DB entity。

### OS-D02：資料語意與資料約束

| 實體 | 關鍵資料／約束 |
|---|---|
| Activity | id、teacherOwnerId、joinCode、state、confirmedMappingVersion、eventCounter、endEventSeq；僅 WAITING→ACTIVE→ENDED |
| Group | id、activityId、displayName、passwordHash、教師專用加密 display secret；unique(activityId, displayName) |
| MemberSession | tokenHash、activityId、groupId、issuedAt、lastUsedAt、expiresAt；不含個人姓名需求 |
| TeacherSession | tokenHash、teacherOwnerId、expiry；不與 Group 憑證相通 |
| SourceWorkbook | id、format、size、immutableBlobPath及fileSHA256（xlsx）；或originalId/snapshotId、canonicalFingerprint（原生）；完整sheet metadata、unsupportedFeatures |
| Question | opaque stable id、activityId、sourceLabel、displayOrder；題組是一個競爭單位 |
| Subquestion | opaque stable id、questionId、sourceLabel、ordinal；單題仍有一個 subquestion |
| MappingVersion | id、activityId、sourceId、status、confirmedAt、sourceFingerprint、contentHash |
| AnswerTarget | mappingVersionId、subquestionId、sheet identity/name、A1 anchor、merge range、candidate evidence |
| Submission | id、activityId、questionId、groupId、requestId、acceptedEventSeq、rank、acceptedAt；unique(activityId,questionId,groupId) 與 unique(activityId,questionId,rank) |
| SubmissionAnswer | submissionId、subquestionId、rawText；所需小題集合恰好齊全，同交易建立 |
| ActivityEvent | activityId、eventSeq、type(start/accepted/end)、submissionId?；unique(activityId,eventSeq) |

所有 child FK 都驗證隸屬同活動，禁止把別場 Question／Group ID 混入。答案不可 UPDATE；資料層禁止正常應用角色覆寫有效 submission。結果以 rank=1 推導，不另維護可漂移的 winner 欄位。伺服器時間僅供稽核，不用 timestamp tie-break。

### OS-D03：提交與結束的單一順序

**不變量**

- I1 每活動／題目／組別最多一筆有效提交。
- I2 每題 rank 為有效提交的 1..N，唯一 rank=1；無提交 N=0。
- I3 每筆有效提交的 acceptedEventSeq < endEventSeq；ENDED 不新增 submission。
- I4 題組所有答案屬同一 submission，無部分成功。
- I5 順位只依已 commit 的伺服器權威順序；UI、網路到達順序或學生時鐘不承諾優先權。

提交交易：先驗證身份與輸入型別／大小 → BEGIN → `SELECT Activity FOR UPDATE` → 重驗證身分、題目所屬、映射版本 → 查同組同題既有提交（有則返回既有「已提交」，無新順位）→ 要求 ACTIVE → 檢查答案 key 集合、每小題完整與長度 → 分配 activity eventCounter+1 → 於該題既有已接受數+1 產生 rank → 同交易 insert Submission／全部 Answer／Event → COMMIT → 才回覆成功。正式 DB unique 約束是最後防線；任何例外 rollback 整筆，不消耗有效順位。

結束交易：驗教師 owner → BEGIN → 鎖**同一 Activity row** → ACTIVE 才轉 ENDED，遞增 eventCounter 並記 endEventSeq → COMMIT。重複結束回傳既有 ENDED，不另產生結束事件；WAITING 不允許直接結束，已 ENDED 不得開始。

提交先持鎖且 commit，結束等候後 commit：提交計入；結束先 commit，提交讀到 ENDED：拒絕。提交持鎖但 rollback：沒有有效提交。所有寫入固定先鎖 Activity，再處理子資料，避免互相顛倒鎖順序。交易內不得做匯出、檔案解析、外部 HTTP 或等待 UI。

PostgreSQL 的 `FOR UPDATE` 對同 row 的衝突存取提供阻擋直到交易結束；具體線性化順序是本設計建立的應用契約，仍須用兩個獨立 DB connection 測試，不能只靠文件推論通過。[官方 row lock 說明](https://www.postgresql.org/docs/current/explicit-locking.html)

代價：同活動不同題也短暫串行。20組規模先求正確，測後再優化；任何更細粒度鎖方案都須保留 end barrier，不能只鎖 Question。

### OS-D04：重送、回覆遺失與錯誤

客戶端每次有意提交建立 opaque requestId；逾時重查前不得重新顯示「失敗可搶第一」。伺服器授權後以 group/question 既有 submission 為最後事實，requestId 只是可觀測與安全重試輔助。同一 requestId 更換 payload 若已接受，返回原狀態或 `REQUEST_REUSED`，不能覆寫；兩個 requestId 也不能穿透組別唯一限制。

回覆丟失 → UI 標「狀態未知」→ GET 本組 snapshot → 若有本題提交顯示已提交；若無且 ACTIVE，可讓使用者明確再送；若 ENDED，禁止補送。離線排隊不得自動在新階段插入資料。錯誤 code 固定：VALIDATION_ERROR、AUTH_REQUIRED、JOIN_INVALID、RATE_LIMITED、NOT_STARTED、ALREADY_SUBMITTED、ACTIVITY_ENDED、MAPPING_INVALID、IMPORT_FAILED、EXPORT_FAILED、SERVICE_UNAVAILABLE。學生訊息不顯示 SQL、秘密、其他組存在性或答案。

### OS-D05：教師與學生真實身份隔離

本機啟動流程建立獨立教師身份，管理憑證由執行者私密注入／設定，僅以教師登入流程核發管理 session；不可提供未授權的公開 teacher-create API，不可把管理 token 放前端 bundle。精確 bootstrap 操作與秘密儲存方式須在實作安全審查記錄。

組密碼由密碼學隨機來源產生，若同活動內碰撞則重生直到各組不同；驗證存雜湊，為教師刷新後可再顯示分發資訊另存 authenticated-encryption display copy，金鑰在執行環境而非 repo／資料庫同處明文。只在 teacher-owner 端點解密，不進 log／trace。不得用 group password 操作教師 API。

成員 session token 至少128-bit不可猜亂數，服務端儲存 hash，採 HttpOnly／SameSite cookie。localhost HTTP 示範與正式 HTTPS 分開配置；HTTPS 使用 Secure，不宣稱 loopback HTTP 等同 TLS。不得把 token 存 URL或 localStorage。學生上送 groupId、teacher=true、role 等欄位一律拒絕或忽略且永遠由 session 推導 group；本設計採 schema拒絕未知敏感欄位。

加入與結束也共用同一順序：較昂貴的組密碼hash驗證先在活動鎖／交易外完成，之後BEGIN並取得與end相同Activity row lock，重查狀態仍為WAITING或ACTIVE、group隸屬及剛驗證的密碼版本未變，才原子insert MemberSession並COMMIT；cookie／token只在commit後核發。若密碼版本改變，釋放交易後重新驗證，不在鎖內慢速hash。join先commit者是已有授權成員，後續ENDED可看結果但不能新增答案；end先commit者即使先前hash正確也拒絕加入，不留下新session。禁止「先read ACTIVE、無鎖insert session」的實作。

每個 teacher 路由做角色＋activity ownership 驗證，GET、POST、下載都要驗。跨活動 IDOR 同樣拒絕。cookie修改端點檢查 Origin／CSRF token，CORS 不開 wildcard credentials。加入錯誤用不洩漏活動／密碼區分的 JOIN_INVALID；伺服器故障顯示另類可重試錯誤。日誌只存 request correlation、結果碼與安全操作摘要，不記答案、密碼、cookie。

### OS-D06：poll snapshot 同步，資料最小化

使用短輪詢 scoped snapshot，先取正確性再考慮 SSE。可用健康本機約500–1000ms poll，遇錯指數退避並顯示離線／未知；具體負載以共同 p95目標驗證。回應必須來自同一個一致性讀取 snapshot（單查詢或 REPEATABLE READ read-only transaction），不可 phase剛讀ACTIVE、其他組結果卻來自之後ENDED而錯誤釋出。

- Teacher snapshot：活動、題目、每組所有有效答案／順位／計數。
- Member WAITING／ACTIVE：活動 phase、可選題目、本組各題 accepted boolean及本組已接受答案；**不含本組 rank、全域 eventCounter、他組數量、他組更新時間或全域 ETag**。
- Member ENDED：phase確認ENDED後，可讀最終各題各組答案與順位。
- cache `private, no-store`；如使用 ETag，只由該角色可見 payload 計算。不要以 activity 全域版本當學生更新通知，否則他組提交頻率會洩漏。

A1提交後A2同步更新；B看不到A的作答變化。重連先覆蓋本地快取再開啟輸入。ACTIVE正確憑證可加入既有組；ENDED拒絕建立新member，但既有未過期session可恢復讀結果。過期session不繞過新身分限制，明確顯示登入已失效，不假裝原結果消失。

### OS-D07：動態解析與映射版本

1. 檔案入口檢查副檔名、OOXML類型、實際大小與展開上限，拒絕損毀／密碼加密／巨集不支援輸入；不執行公式或外部連結。
2. 原檔獨立保存：xlsx計檔案SHA-256；原生Sheets先完整copy為snapshot、讀回核對全部tabs，保存canonical結構指紋而非冒稱xlsx檔案hash。解析不能修改original或snapshot。讀所有候選sheet metadata、值、合併範圍、可辨標記、題號與子題結構。
3. 依標記／題號鄰近結構／格式提出候選，附來源與歧義，不以「所有空白」當答案，不以6題或4題常數當輸出。
4. 每題及子題有穩定opaque ID；同一解析版本中人工改格不改ID。顯示題號可以重複，但需教師選定來源／校正或排除重複，不能靠排序猜對應。
5. 對每格保存 worksheet identity與名稱、question/part ID、A1、merge範圍、mapping version與source fingerprint；合併格canonical target為左上主格。相同sheet同一合併區間映射視為衝突。
6. 教師預覽題數、格數、題號、小題及目標highlight；人工選格必須明確標成答案區，拒絕公式、題目文字、越界、缺漏與重疊。不是讓校正變成可任意覆寫所有內容。
7. 確認時重新驗證完整性，保存 mapping hash/version與source fingerprint（xlsx hash或原生canonical結構指紋）；開始再次驗。修改、確認和開始皆持同一Activity鎖，避免開始與校正競態。WAITING重新匯入或校正會取消原確認；ACTIVE之後禁止換來源／映射。

題組G5/G6/G8/G9在官方樣本是小題標記，不是答案格。候選格與merge必須動態核對，座標僅用作fixture oracle。

位置變更的新檔重新解析，存入新A1是正確映射，不等於硬編碼。某些格式無法確定就停止並要求人工校正，不靜默猜測。P1題組一題多小題，官方樣本4題／6格，不可拆成6題。

### OS-D08：原工作簿完成版與文字安全

ENDED後載入同一source fingerprint（.xlsx hash或原生canonical結構指紋）的不可變來源副本、同一confirmedMapping、同一最終結果snapshot，逐題取rank1那筆全部小題rawText，只改其target cell。沒有效答案不寫入。用工作簿字串型別，不把以`= + - @`起首內容當formula；UI使用text rendering，不用HTML插入。

匯出先寫暫存檔 → 重新讀取比對 → 成功後提供檔案；失敗不送可誤認成功的殘缺下載。檢查 sheet名稱／數量、非目標值與公式、合併區間、行高列寬、字型填色邊框對齊、number format與列印設定等支援特徵，並在對應人工驗收案例開Excel或Sheets檢視；不把每次匯出的人工作業設為runtime成功門檻。任何不支援特殊物件必須在匯入預覽列出限制或拒絕，不宣稱所有xlsx保真。ExcelJS僅為adapter候選，保真性由測試決定，不由選用套件名稱決定。[官方專案](https://github.com/exceljs/exceljs)

原件hash不變；兩次匯出語意相同，不要求zip二進位完全一致。下載檔名區分 `original` 和 `completed`；完成版不是結果摘要表。來源缺失／hash改變／mapping缺失／磁碟滿時停止匯出並保留原活動結果。

原生Sheets路徑遵守common/SHEETS-FEASIBILITY.md：從同一凍結snapshot再copy整個工作簿成completedId，不能結算時重copy原件。重新讀metadata匹配tabs／merge anchor，不假設sheetId不變。write guard禁止originalId／snapshotId；只用stringValue或RAW和最小field mask更新合法目標，不寫非目標格式或公式。runtime只在機器讀回型別、預期答案、未寫入格與必要格式檢查通過後才標verified；GS-F04／GS-F08須另留人工看表驗收證據，但不要求每次匯出先人工看表。runtime verified不等於人工驗收PASS；.xlsx fallback持續保留。

來源canonical fingerprint包含所有tabs每格原值、型別與公式，包含所有答案目標原值，不能只算非目標格。由最終winner與凍結mapping推導expected_write_set E，實際written_cells W須等於E；完成版diff只允許W內本次有winner且實際寫入格的userEnteredValue改成精確預期字串；其格式仍保留，未作答答案格及其他未寫入格須與snapshot一致。所有mapping targets一律豁免的比較是不合法的，外部改未作答格應被檢出。

copy/write並非跨API原子，輸出operation記pending／verified／failed／unknown、操作識別及已知副本ID。逾時先查證實際結果再決定重試，無法確認則unknown交人工，不盲重複copy、不自動刪除或改共享。來源確認後變動不影響已凍結輸出；snapshot或mapping fingerprint變動則停止。GS-F01～07是早期固定winner fixture驗證；GS-F08待完整產品活動。

CSV：每有效提交的每小題一列，包含原題號、小題、組別、原答案的安全文字表示、權威序號、順位與winner flag。所有不受信任文字欄位（含來源題號／小題標籤）都作安全編碼，不只答案。若原文以單引號、TAB、CR或LF起首，或略過前導共同空白集合後以 =、+、-、@ 起首，先加一個單引號；其他原文不改。原有單引號因此變成雙單引號，解碼時只在第一個單引號後符合上述需編碼條件（另一單引號、TAB/CR/LF或危險公式前綴）時移除第一個，避免與原字串混淆。再以CSV引號規則處理逗號／雙引號／換行，UTF-8編碼明示。核對時解開安全編碼再比rawText；實際Excel／Sheets開啟亦須驗證不執行公式。不能為字串表面相同而執行公式。

### OS-D09：Google Sheets前置spike與共同P1 URL整合

URL UI仍是共同P1，僅把原生資料與權限可行性spike前移到3.6；不改47 FR、DEC-010或提交順位／計分規則。先以1.5整理文件與可用來源，獲准實作後用真實兩樣本完成GS-F01～07，7.4再整合產品URL入口及已驗證輸出路線，8.1完成真實GS-F08。

URL只解析允許的HTTPS Google Sheets ID，拒絕任意URL、file、localhost、私網及轉址逃逸。使用受支援且明確授權的存取流程；既有助理連線可讀不等於產品OAuth已授權。評估per-file drive.file及選檔，但不保證任意URL可用；新增OAuth grant、服務帳號、token保存或持續存取須當次授權。本次只改文件，不執行上述授權。

確認來源可讀／完整可copy／目的可寫與繼承權限，不要求公開或擴權。403/404/429、授權撤銷、逾時都明示，不當空表成功。original、snapshot、completed三ID分開，完整來源凍結及寫入讀回詳OS-D07～08與共同附錄。技術spike不能關閉EXT-01／02；若課程另要求原線上ID更新，先處理與DEC-010相容的明確決策，不直接改原表。

### OS-D10：可存取性與展示

教師頁專業簡潔；學生頁適度遊戲化，手機360px寬能完成輸入、錯誤修正與查看結果。控制項有label與鍵盤焦點，loading避免重複操作，顏色不作唯一狀態訊號。P0結果在ENDED即可直接讀；P1動畫可略過、尊重減少動態偏好，不延遲下載或改變排名。每組勝出數是rank1題數，有效參與數是有submission的題數，題組不按小題重複計；不得標答對率。

## Risks / Trade-offs

| 風險 | 處置／仍需證據 |
|---|---|
| EXT-01／02 課程不接受xlsx或副本 | 提前由授權同學詢問，保留adapter邊界；未答覆不關閉風險 |
| 解析器只適用熟悉樣本 | 未見過的移位／多sheet／合併格fixture和人工校正驗證 |
| ENG-06原生Sheets權限／快照／完成版尚未證明 | 前移3.6真實spike，GS-F01～07與完整產品後GS-F08分開，EXT-01／02不因技術成功關閉 |
| workbook reader/writer損失版面 | 範本保真spike先做，列出支援契約，遇 unsupported 明確阻擋 |
| Activity row lock吞吐有限 | 測20組，不過早分散鎖；若達不到目標先量測transaction時間 |
| polling帶來延遲與洩漏 | scoped DTO／ETag；健康本機p95實測，不承諾跨網路公平 |
| teacher密碼／下載外洩 | owner checks、日誌遮罩、隔離profiles、秘密掃描與影片檢查 |
| 時限接近而P1不足 | 不刪P0；兩組共同變更P1並保留原目標與理由，不私自分叉 |

## Migration Plan

新建產品：建立schema migrations，清楚分開測試seed與真實資料；首次啟動只準備教師身份，不預設假提交。匯入前先有可回復備份／來源hash。迭代前備份DB與source，migration失敗不繼續開賽。rollback使用相容上一版本或還原成對DB＋來源快照；不回滾單邊造成已接受答案失蹤。正式資料永久刪除與外部部署不在本規格授權範圍。

## Verification Strategy

單元：空白集合、答案集合、範圍／合併canonicalization、rank投影、CSV文字安全。
整合：真PostgreSQL交易及獨立連線barrier、API權限與DTO、不可變source與mapping。
端對端：teacher＋A1/A2＋B1隔離contexts，離線／回覆丟失／遲到狀態、手機UI。
人工：工作簿保真、實體Sheets開啟、未知版型校正、≤5分鐘Demo。具體案例及證據模板在docs/ACCEPTANCE.md、common/SHEETS-FEASIBILITY.md與docs/evidence/，**目前全部產品測試未執行**。

## Open Questions

EXT-01／02、EXT-03時區／表單；共同限制實際核定；teacher bootstrap操作；library versions及格式支援；P1 URL存取路線。每題均有owner角色與關閉證據，見DELIVERY-PLAN，不以「程式能跑」替代外部確認。


## Task 1.4 環境落地紀錄

2026-11-22 本機入口增補：根目錄 Windows `.cmd`／macOS `.command` 呼叫不依賴套件的 `tools/launch.mjs`，預檢 Node／pnpm／三埠後安裝鎖定套件並啟動原有 `tools/dev.ts`。機器路徑保存在 Git 忽略的 `.local/launcher.json`；Windows 中文使用者路徑採外部 ASCII 執行／資料／暫存目錄，現有資料明確沿用，不自動搬移或刪除。新 Windows 目錄套用使用者＋SYSTEM ACL；既有目錄不自動變更。外部 pnpm store 的 Fastify 型別以 tsconfig 路徑對齊同一宣告，Vite 雙入口以絕對來源路徑解析。沒有新增產品 API、資料模型或架構元件，不改圖表；見 [操作說明](../../../docs/LOCAL-SETUP.md) 與 [驗證](../../../docs/verification/LOCAL-LAUNCHER-2026-11-22.md)。

沿用 OS-D01：React/TypeScript + Fastify + 真實 PostgreSQL + ExcelJS，精確套件版本與 integrity 見 package.json/pnpm-lock.yaml。Node 固定24.22.1，pnpm11.25.0。
本機開發透過固定 `embedded-postgres@17.11.0-beta.19`（Node 啟動器的 beta 標籤）啟動 PostgreSQL17.11，只監聽 loopback、使用SCRAM；不變更業務資料庫與權威交易設計。此啟動器為開發便利選擇，非部署方案；目前驗證macOS ARM64，其餘平台未驗。
Google Drive只存程式碼；執行資料與開發DB設定置於使用者本機非同步目錄，0700/0600且不進Git。真隨機秘密於首次啟動生成；初始化資料庫時以umask0077保護啟動器暫存密碼檔。不存在學生資料seed或教師登入假端點。
本切片僅環境migration、健康檢查及環境頁；不消費共同組數／答案長度等暫定限制，不變更common核定狀態。業務授權、最小權限DB角色、正式schema與高風險交易測試仍屬後續任務。

## 本機實作對照（2026-11-06）

- 入口：`src/server/product.ts`、`security.ts`、`workbook.ts`；DB 約束：`db/migrations/002_quizflow.sql`；UI：`src/web/main.tsx`。
- 資料模型將 SourceWorkbook／MappingVersion 凍結資訊存 activities 的 bytea／JSONB／雜湊，SubmissionAnswer 存 submissions.answers JSONB；概念實體未逐一拆表，完整子題集合仍於同交易驗證。
- ExcelJS 用於解析／讀回，yauzl 有界解壓，fflate 保留原 ZIP entries；只替換目標 cell XML，檢查其他內容及原格式，避免重存整本工作簿破壞。
- UI 750ms 短輪詢，失敗退避至 8 秒；先查本組 snapshot 才恢復未知提交。尚未完成全部斷線注入與 p95 負載驗收。
- 本機 bootstrap 由 config 產生教師私密密碼檔、scrypt hash、獨立 owner；`quizflow_app` 為受限應用角色。
- Google URL adapter 只有公開來源下載 .xlsx fallback；原生 copy／snapshot／completed／OAuth 設計仍未落地，不能把此 fallback 記為 3.6／7.4 完成。
- 檢查與操作證據見 `docs/verification/PRODUCT-LOCAL.md`，未測分支保留 NOT_RUN。

## 進階驗證補強（2026-11-07）

`tests/advanced.test.ts` 使用全新PG資料目錄、多連線活動鎖barrier、測試DB專用故障trigger與本機HTTP代理；不新增正式故障API。`src/web/client-api.ts` 將傳輸中斷（含收到headers後body截斷）統一為UNKNOWN，StudentQuestions保存待查證題號並在scoped snapshot恢復後更新訊息，不自動補送。匯入於昂貴處理前驗owner。UI學生入口使用當前埠。測試時鐘僅以隔離DB timestamps調整；p95測量為ack-to-API-snapshot，仍需另做完整瀏覽器commit-to-render驗收。

## 九項更新設計｜2026-11-17

- 班級與輪次：activities保留既有row作第一輪及class_id根；下一輪新activities row，round_number遞增。組別與member sessions永遠屬根活動，不複製密碼。每輪來源／questions／submissions／Google操作各有activity id，唯一提交約束仍在輪次內。會員查最後released輪次，教師可編輯尚未released的WAITING草稿；開始新輪才發布切換。
- 交易：提交、開始、結束、判定、公布及建立下一輪按class根→round順序鎖定；提交顯式roundId，第一輪省略僅為舊API相容，之後缺省或舊輪409。歷史結果與下載用明確round id，不讀最新草稿。
- 模式與權限：預設speed；WAITING可改mode/showText，ACTIVE後資料庫及API鎖定。correctness在ENDED後才可逐submission/part判對錯；unjudged保留。依rank掃描，遇首個未判即未確定；首個對且前面全錯才勝出；全錯或無提交可確定無winner。公布原子保存winner快照，之後判定／快照不可變。speed結束即公布，相同舊行為。
- 同一結果來源：outcomes模組供snapshot、CSV勝出欄、Excel答案集合、Google nativeWrites、summary與review共用。correctness公布前所有正式下載拒絕；member DTO只own/等待，不含教師判定／候選winner；projection獨立安全DTO，公布後也必須手動切結果。
- 題文：parser在動態題號與答案欄之間找同列非公式文字，Part.prompt唯讀，validateMapping不接受覆寫prompt。只.xlsx且showText=true才進member DTO；nativeGoogle關閉題文。官方題組只顯示各小題提示。
- 草稿：既有mapping-draft保存；mode/showText獨立手動保存。客戶端比較saved與draft，只在HTTP成功後顯示已儲存；失敗保留dirty，重開從伺服器讀回。
- QR：本機產生QR，只有配置有效私網joinBaseUrl才提供手機連結。URL只code，無組密碼／token；預設loopback與嚴格Origin不變。LAN需明確opt-in私網IP，僅Web端口透過Vite代理連本機API；DB/API不對LAN監聽，不改防火牆，不用公開tunnel。未啟用時提示手動加入，手機及教室後排V&V分開列BLOCKED/NOT_RUN。
- 遷移：005新增class_id、round_number、mode、show_text、published、released與judgements，既有ENDED速度輪設published，資料及Googlecredentials不動。保留accepted submission不可變；只將group FK由round/group組合改為根組別id，應用層與FK共同核對class，禁止跨班。

## 2026-11-21 收尾修正

投影端一次只輪詢一個狀態請求，手動揭曉綁定目前輪次與請求版本；輪次或公開狀態變更即清除，延遲回覆不能通過請求閘門，渲染也需目前輪已結束且公布、結果輪次相符。教師端LAN加入連結保持與QR一致；剪貼簿不可用時聚焦並選取唯讀連結，提示手動複製。線上Google Sheets為課程要求，.xlsx是fallback；不變更原生完成副本寫入目標，原件回填的外部認定未決。

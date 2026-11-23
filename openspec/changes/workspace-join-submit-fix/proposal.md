## Why

使用者2026-11-24要求組別加入資訊在教師工作台即可取得，並回報同瀏覽器學生作答沒有到教師端。現行服務紀錄實際出現crypto.randomUUID is not a function，發生在fetch之前且try/finally之外；先前PR #7尚未套用。

## What Changes

- 工作台每張活動卡提供組別加入資訊，原活動頁的密碼／學生入口及QR一併移到此區。資訊依teacher owner按需取得，密碼預設遮蔽，無須進活動。
- 本機學生入口使用活動classroom ID＋組別的唯一localhost子網域，host-only cookie隔離不同活動及A/B組，舊入口仍相容；LAN入口不改成localhost。
- 整合先前e8ca188中已測試的getRandomValues UUID v4、try/finally保護及真表單回歸。保留UNKNOWN沿用requestId、成功／already_submitted鎖定server答案。
- 不改搶答規則、資料目錄、Google設定或權限，不需migration。本分支接續PR #10，未merge外部PR。

## Capabilities

### New Capabilities

### Modified Capabilities
- `teacher-console`: FR-M05-01工作台直接分發加入資訊。
- `student-client`: FR-M06-01～04本機同瀏覽器入口與提交復原，保留FR-M04-03／04冪等與首答鎖定。

## Impact

ActivityList、JoinInfoPanel、StudentQuestions、共享學生網址helper、Origin白名單、join-info DTO補classroomId及DOM／API回歸。僅OpenSpec，SpecKit同步待整合者核對。

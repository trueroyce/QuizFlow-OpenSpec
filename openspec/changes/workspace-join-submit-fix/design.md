## Decisions

1. JoinInfoPanel位於工作台活動卡之外的同層，避免嵌套button或展開即導航。依按鈕載入owner保護join-info，密碼預設遮蔽，展開才顯示QR；回收區不提供加入操作。活動備課頁移除重複入口，保留返回工作台。
2. 本機連結以qf-<class UUID>-g<1..20>.localhost區隔cookie主機，join-info提供根classroomId，換輪仍共用同一班的入口；舊group-a／group-b localhost與LAN入口保持相容。Origin只新增嚴格UUID＋1..20的localhost模式，拒絕偽裝外部domain。不信任主機作為身分；仍以session認組與授權。
3. 提交UUID永遠使用getRandomValues的16bytes與v4 version／variant位元；不使用Math.random。產生requestId及API提交納入try/finally，任何例外均解除sending。UNKNOWN保留同一key與payload，已接受的答案只從snapshot.own顯示並鎖定。
4. 先在隔離副本完成回歸與合成瀏覽器三分頁驗證，commit/push後才以原QF_DATA_DIR／Google設定／LAN重啟。沒有對真實活動送測試答案。

## Verification

缺randomUUID與亂數例外由真React DOM表單測試。唯一入口／owner取資訊／教師member兩種cookie共存由API驗證。另用同一in-app browser三分頁，在合成活動以A、B組實際登入及送出，教師頁看到2筆有效提交及兩組原文；不是手機或真Google測試。

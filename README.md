# 貝拉的集章手冊

每天前進一點點，今天都比昨天的自己更好

[開啟私人同步版](https://bella-stamp-book-27.dream07cat.chatgpt.site)

月曆與集章冊共用五種章：運動、閱讀、畫畫、英文、日文。點選日期或印章可查看當天的紀錄，每八枚章收藏一張水彩貼紙。

運動、閱讀（15／30／60 分鐘）、英文（15／45／90 分鐘）和日文（10／15／25 分鐘）的章可以選銅、銀、金等級，用來累計本週和每月時間，分鐘數在 index.html 的 SUB。連續天數有總計和五種章各自的，7 天內可以休息一天不中斷。

貼紙簿共 37 款：28 款一般貼紙依序收集，9 款隱藏貼紙要靠線索解鎖。貼紙圖在 index.html 的 ART 陣列，隱藏款的線索和條件在 rares。

直接開啟 index.html 也能使用單機版。單機版只儲存在目前瀏覽器，匯出備份後可在私人版匯入。請勿提交個人備份資料。

## 放上 Cloudflare 同步紀錄

worker.js 負責同步，章存在 Worker 的 Durable Object。從 Cloudflare 匯入這個 repo 就會部署，之後推上 main 會自動更新。部署後在 Worker 的 Settings › Variables and Secrets 新增 Secret，名稱 PASSCODE，內容是至少 12 個字的通關密語，請勿寫進這個公開的 repo。每台裝置第一次開啟時輸入一次。離線也能蓋章，連上後自動補傳。

# 蒙城就业通
https://jobs.rockyu.ca/ · 免费中文求职导航与加拿大远程招聘。

## 数据
[Jobicy 免费 Jobs API](https://jobicy.com/jobs-rss-feed) 每次取最新 50 条加拿大搜索结果，仅展示地区明确列出 Canada 的记录。保留 Jobicy 出处与职位原链接。非全量数据库。地区提示只依据职位名称或地区原文，不能保证符合魁省居住条件。每日重建列表，按来源 ID、URL、公司与职位名称及工作类型去重。同名不同团队可能合并。到期不再展示。

## 同步
GitHub Actions 每天 10:23 UTC 启动，也可手动运行 Daily Canadian jobs。测试及翻译成功后仅提交 feed.json。失败请看 Actions 日志。网站并行读取 main 的公开 feed.json 和部署时的 dist/feed.json，选最新快照。打开后每小时重查，30 小时提示延迟，72 小时停止展示。浏览器会请求 GitHub 原始文件，搜索内容不会传给该请求。公开仓库长期无提交时检查 Actions 是否暂停。

机器翻译使用 [Helsinki-NLP OPUS-MT](https://huggingface.co/Helsinki-NLP/opus-mt-en-zh)，以 titles.json 校订标题。首次本地快照使用 Argos Translate en_zh 1.9 衍生模型。致谢 Jörg Tiedemann、Santhosh Thottingal 和 OPUS 团队。翻译可能出错，以英文原文及招聘方说明为准。

## 发布
Python 3.12，依赖见 .github/workflows/jobs.yml。执行 python -m unittest。使用 python -m http.server 8000 --directory dist 本地预览。发布前将最新有效 feed.json 复制到 dist/feed.json，使用 npx wrangler deploy。仅使用 rockyu-jobs，不需要数据库或付费翻译接口。网页变更需要部署，日常职位数据更新独立于网页发布。

## 蒙特利尔本地目录
local.json 仅包含公开雇主链接、地点、编号与自拟中文标签。checked 是人工核对日期，reachable 仅表示 HEAD 返回 HTML 成功。每日 11:41 UTC 使用 GitHub Actions 按 robots 规则检查 Walmart、Compass 和 Scotiabank，跳过 FedEx；不抓取职位正文。404 或 410 移除，跳转、拒绝及超时不续期，满 14 天自动隐藏。新链接需审核后加入。站点优先取根目录清单，网络失败时用发布快照。更新允许域名时同步核查条款和前后端列表。

market.py 每日检查加拿大政府 Job Bank 开放数据目录，新月报发布后按 NOC 2021 部分职业代码、城市和首次发布日期统计。仅作历史参考。数据按 Open Government Licence – Canada 使用。

## 每日本地发现
.github/workflows/discover.yml 每天 12:17 UTC 运行，支持手动触发。从 Walmart Canada、Accor、Scotiabank 及 employers.py 列明的 15 个雇主公开站点地图或招聘索引匹配指定城市及职业，使用原创中文分类词，保留原始申请入口。按 robots 规则访问，不复制职位正文。仅收录可识别的索引记录，不能代表完整招聘市场。云端只提交 discovered.json，不需要 Cloudflare 密钥。发布时将根目录最新 JSON 复制到 dist 作为网络异常时的备用数据。

自动记录按雇主域名和编号合并双语条目，与人工列表按编号及链接去重。成功获取索引后移除不再出现的自动条目，单源故障最多保留三天并在 Actions 报告异常。人工链接独立按 14 天及可达性规则处理，自动来源完全失败时不覆盖文件。网站加载及每小时刷新读取 GitHub main 的数据。本地职位筛选有仓库、餐饮、零售、行政、配送、物流、生产维修和安保八类；Job Bank 历史统计仍仅显示有统计的原四类。执行 python3 -m unittest 和 node --test test_local.cjs 验证规则，python3 discover.py 可本地同步。

## 商家投稿
投稿、公开职位和私有审核分别在 /employers、/employer-jobs、/moderation。Cloudflare Access 须对 /moderation 启用仅管理员策略，并把 ACCESS_TEAM（团队域名，不含 https）、ACCESS_AUD（该应用的 Audience）及 OWNER_EMAIL 注入 Worker 运行时。未配置时拒绝开放投稿及审核。测试：npm ci && npm test，以及 python3 -m unittest。部署使用 wrangler.toml 中的 Cloudflare Workers、SQLite Durable Objects 和限流绑定；不要用仅上传静态文件的方式替代部署。

公开表单只收雇主职位，不接收简历和附件。待审与发布默认保留 30 天，拒绝或下架立即删除。Cloudflare 构建仅随代码变动发布；每日四份数据快照继续由原有流程更新，不重新部署。

# 蒙城就业通
https://jobs.rockyu.ca/ · 免费中文求职导航与加拿大远程招聘。

## 数据
[Jobicy 免费 Jobs API](https://jobicy.com/jobs-rss-feed) 每次取最新 50 条加拿大搜索结果，仅展示地区明确列出 Canada 的记录。保留 Jobicy 出处与职位原链接。非全量数据库。地区提示只依据职位名称或地区原文，不能保证符合魁省居住条件。每日重建列表，按来源 ID、URL、公司与职位名称及工作类型去重。同名不同团队可能合并。到期不再展示。

## 同步
GitHub Actions 每天 10:23 UTC 启动，也可手动运行 Daily Canadian jobs。测试及翻译成功后仅提交 feed.json。失败请看 Actions 日志。网站并行读取 main 的公开 feed.json 和部署时的 dist/feed.json，选最新快照。打开后每小时重查，30 小时提示延迟，72 小时停止展示。浏览器会请求 GitHub 原始文件，搜索内容不会传给该请求。公开仓库长期无提交时检查 Actions 是否暂停。

机器翻译使用 [Helsinki-NLP OPUS-MT](https://huggingface.co/Helsinki-NLP/opus-mt-en-zh)，以 titles.json 校订标题。首次本地快照使用 Argos Translate en_zh 1.9 衍生模型。致谢 Jörg Tiedemann、Santhosh Thottingal 和 OPUS 团队。翻译可能出错，以英文原文及招聘方说明为准。

## 发布
Python 3.12，依赖见 .github/workflows/jobs.yml。执行 python -m unittest。使用 python -m http.server 8000 --directory dist 本地预览。发布前将最新有效 feed.json 复制到 dist/feed.json，使用 npx wrangler deploy。仅使用 rockyu-jobs，不需要数据库或付费翻译接口。网页变更需要部署，日常职位数据更新独立于网页发布。

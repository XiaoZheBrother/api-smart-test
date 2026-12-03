# api-smart-test

一套在命令行运行的接口测试 skills。输入 GitHub 仓库链接或本地仓库路径、改动分支和 Markdown 技术文档，即可生成测试清单、含 cURL 的可读用例和 Postman collection，并在指定测试环境执行。

## 开始使用

在项目根目录启动支持 Agent Skills 的命令行工具，输入：

~~~text
$api-test-workflow 使用本地仓库 D:\projects\example 的 feature/profile 分支，
技术文档取该分支的 docs/profile.md，仅确认 case。
~~~

默认先确认清单，再确认用例。也可以指定「仅确认 case」或「自主执行」。分析与渲染使用 Git 和 Node.js 18+，执行 collection 另需 Newman 6。任务产物保存在本地任务目录。

[入口 skill](.agents/skills/api-test-workflow/SKILL.md) · [执行依赖与环境配置](.agents/skills/run-api-cases/SKILL.md) · [完整方案](docs/architecture/api-test-skills-proposal.md)

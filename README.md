# 智能接口测试（api-smart-test）

**智能接口测试**是一组六个面向命令行 Agent 的接口测试技能。它从 Markdown 技术文档提取验收规则，用 Git diff 定位受影响的 HTTP 接口，生成测试清单、含 cURL 的可读用例和 Postman collection，再用 Newman 执行断言并生成报告。实现与文档冲突时，测试保留文档约定的预期。

**Agent Skills for spec-driven HTTP API testing.** Use `api-test-workflow` to generate an API test checklist, runnable Postman collection and cURL examples from Markdown requirements and a Git branch. Run the collection with Newman to get per-case assertion results.

**标签 / Topics** · `agent-skills` · `api-testing` · `test-automation` · `test-case-generation` · `http` · `postman-collection` · `newman` · `curl`

## 开始使用

克隆仓库，在项目根目录启动支持 Agent Skills 的命令行工具。提供待测仓库（GitHub 链接或本地路径）、目标分支和 Markdown 技术文档，输入：

~~~text
$api-test-workflow 使用本地仓库 D:\projects\example 的 feature/profile 分支，
技术文档取该分支的 docs/profile.md，仅确认 case。
~~~

默认先确认清单，再确认用例。也可以指定「仅确认 case」或「自主执行」。四个辅助脚本使用 JavaScript（ES 模块，文件扩展名为 `.mjs`），运行环境为 Node.js 18+。读取仓库使用 Git，执行 collection 使用 Newman 6。任务产物保存在本地任务目录。

## Agent 入口与技能索引

| 任务 | Skill |
| --- | --- |
| 发起、确认或恢复完整测试流程 | [api-test-workflow](.agents/skills/api-test-workflow/SKILL.md) |
| 从技术文档提取验收规则，核对分支差异 | [analyze-api-changes](.agents/skills/analyze-api-changes/SKILL.md) |
| 生成可评审的业务测试清单 | [generate-api-checklist](.agents/skills/generate-api-checklist/SKILL.md) |
| 生成可读用例、cURL 和 Postman collection | [generate-api-cases](.agents/skills/generate-api-cases/SKILL.md) |
| 配置测试环境，用 Newman 执行用例 | [run-api-cases](.agents/skills/run-api-cases/SKILL.md) |
| 生成可追溯到清单和断言的执行报告 | [report-api-results](.agents/skills/report-api-results/SKILL.md) |

[完整方案](docs/architecture/api-test-skills-proposal.md)

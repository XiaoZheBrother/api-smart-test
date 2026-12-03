---
name: report-api-results
description: 从接口用例执行结果生成能回溯到 checklist、步骤和断言的终端与 Markdown 报告。
---

# 输出报告

从本 skill 目录定位入口，运行 node ../api-test-workflow/scripts/workflow.mjs report <任务目录>。读取当前版本的 execution-results.json 和关联输入，生成 report.md 并打印终端报告。若版本过期，展示原因并按已授权的模式重新执行。

用 case ID、步骤 ID 和断言 ID 对应 cases.md；按 checklist ID 回溯 checklist.md 和 change-context.json 中的证据。向用户说明通过、失败和未执行的用例数量，区分环境缺口与实际断言失败。给出可读用例、collection 和报告路径。

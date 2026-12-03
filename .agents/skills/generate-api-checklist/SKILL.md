---
name: generate-api-checklist
description: 将接口行为变更证据转换为可评审的 Markdown 测试清单，支持范围反馈。
---

# 生成 checklist

读取任务目录的 change-context.json 和 technical.md，按独立可观察行为拆分场景，覆盖本次变化及有依据的回归场景。输出 checklist.md，开头列出仓库来源、目标分支、目标提交、基线与实际起点。每个条目以三级标题开头，格式为「### CHK-001 场景标题」（ID 后有空格）。记录触发条件、预期行为、变更/文档依据、必要时的待澄清事项。区分验证范围与执行条件：缺少测试地址仍可生成清单。

修订时保留未变化条目的 ID。向用户展示能够决定覆盖范围的内容；对授权继续的模式直接交给 generate-api-cases。

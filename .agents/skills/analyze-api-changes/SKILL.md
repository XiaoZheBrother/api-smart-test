---
name: analyze-api-changes
description: 基于 GitHub 或本地 Git 分支与技术 Markdown 分析受影响的 HTTP 接口和可观察行为。
---

# 分析改动

运行 node scripts/context.mjs <仓库> <分支> <任务目录> <文档> [基线]（脚本路径相对于本 skill）。文档用 repo:路径 从目标提交读取，file:路径 读取本机文件，或用 - 从标准输入读取正文。使用 Git CLI；关联 GitHub 且安装并登录 gh 时查询 PR 基线。不能确定基线时询问用户。保存脚本输出的 repository-context.json 和 technical.md。

按已记录的 start、head 在 repository 内用 git diff 和 git show 检查已提交内容，即使当前工作树位于其他分支。将文档期望与改动、新旧分支和已有测试对照，沿调用链定位真实 HTTP 方法、路由、触发条件和可观察结果。遇到控制器之外的变更，寻找能触发变化的入口。区分删除行为和新增行为；文档与代码冲突时保留两个来源。

写 change-context.json：保留 repository-context.json 中的范围信息，增加 changes 数组，每项记录 behavior、endpoint、conditions、expected、evidence（提交文件/符号与文档段落），以及 unresolved。从目标项目的路由定义或网关配置核实 HTTP 入口；仅提供非 HTTP 协议时，在 unresolved 中注明执行条件。

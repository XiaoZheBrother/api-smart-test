---
name: analyze-api-changes
description: 基于 GitHub 或本地 Git 分支与技术 Markdown 分析受影响的 HTTP 接口和可观察行为。
---

# 分析改动

运行 node scripts/context.mjs <仓库> <分支> <任务目录> <文档> [基线]（脚本路径相对于本 skill）。文档用 repo:路径 从目标提交读取，file:路径 读取本机文件，或用 - 从标准输入读取正文。使用 Git CLI；关联 GitHub 且安装并登录 gh 时查询 PR 基线。不能确定基线时询问用户。保存脚本输出的 repository-context.json 和 technical.md。

先独立阅读 technical.md，按条提取本次交付的行为承诺。记录规则 ID、文档章节、适用条件、例外和预期结果，区分背景、备选方案与本次验收范围。文档自身含糊或条款矛盾时记录具体疑问；保留其他已明确的规则。

然后按已记录的 start、head 在 repository 内用 git diff 和 git show 检查已提交内容，即使当前工作树位于其他分支。将文档期望与改动、新旧分支和已有测试对照，沿调用链定位真实 HTTP 方法、路由、触发条件和可观察结果。遇到控制器之外的变更，寻找能触发变化的入口。区分删除行为和新增行为；实现与明确条款不一致时，同时记录文档预期和代码现状。未找到实现时注明查过的入口或符号，保留该条款。反向检查 diff，将缺少文档依据的外部行为单列为「文档外影响」，交用户决定是否纳入验收。

写 change-context.json：保留 repository-context.json 中的范围信息，增加 changes 数组，每项记录 behavior、endpoint、conditions、expected、evidence（提交文件/符号与文档段落），以及 unresolved。changes 中每条文档承诺均须有记录，可通过规则 ID 关联同一承诺的多条路径；expected 始终保存文档预期，另记实现证据或缺口。只有代码证据的影响放入独立的 undocumentedImpacts 列表。文档已约定的 HTTP 入口可直接用于构造请求；另从路由或网关配置核实实现现状；仅提供非 HTTP 协议时，在 unresolved 中注明执行条件。

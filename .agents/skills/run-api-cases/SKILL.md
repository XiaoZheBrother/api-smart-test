---
name: run-api-cases
description: 通过 Newman 在选定的测试环境执行已审核的 Postman collection，按步骤和断言保存结果。
---

# 执行 collection

使用 Node.js 18+，在本 skill 的 scripts 目录可解析 newman@6。也可安装到独立目录（npm install --prefix <工具目录> newman@6），然后设置 NODE_PATH 为其 node_modules 绝对路径。只在运行已就绪 HTTP 用例时需要该依赖。

准备本地环境 JSON，键值映射，例如 {"baseUrl":"http://127.0.0.1:8080","recordId":"test-1"}。baseUrl 用实际获准测试的地址且不带末尾斜杠。使用测试数据，确认每条 case 的文字前置条件；无法满足时在生成阶段记录 blocked，并按当前模式处理变更。凭据在运行时提供，不写入用例或报告。

从本 skill 目录定位入口，运行 node ../api-test-workflow/scripts/workflow.mjs run <任务目录> [环境文件]。命令先检查确认版本与渲染一致性，每条就绪用例独立运行 collection 对应文件夹，步骤按序共享提取变量。缺变量或被标记 blocked 的用例保留未执行原因。结果见 execution-results.json。断言或请求失败仍继续其他独立用例并生成结果；工具启动失败须先修复依赖。仅使用本任务本次运行结果生成报告。

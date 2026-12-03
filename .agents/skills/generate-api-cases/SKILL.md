---
name: generate-api-cases
description: 从已确定范围的 checklist 生成同源可读用例、可导入 cURL 和 Postman collection。
---

# 生成 case

读取 checklist.md 和 change-context.json，按文档条款构造请求和预期断言，结合项目配置查证环境变量与数据准备方式。即使代码中缺少对应实现或已有测试断言相反结果，也沿用文档预期。例如文档约定 GET /records/summary 返回 200，该路由未注册时仍生成请求并断言 200，实测 404 即失败。编写 UTF-8 cases.json 数组，每条用例关联一个清单 ID；一个清单可对应多条用例，保留各自的稳定 ID。已初始化任务运行 node ../api-test-workflow/scripts/workflow.mjs render <任务目录>（从本 skill 目录定位脚本）。单独使用时先初始化任务，提供 change-context.json 和 checklist.md，并按所选模式确认。

示例结构（示例路由仅说明格式）：

~~~json
[{"id":"CASE-001","check":"CHK-001","title":"读取指定记录","preconditions":"准备一条测试记录","steps":[{"id":"read","title":"验证返回名称","method":"GET","path":"/records/{{recordId}}","headers":{"Accept":"application/json"},"assert":[{"id":"ok","path":"status","equals":200},{"id":"name","path":["name"],"equals":"example"}]}]}]
~~~

path 为相对 HTTP 路径，可含查询串。外部参数使用 {{name}}，baseUrl 由执行环境注入。body 可为任意 JSON 值，省略 body 和显式 null 含义不同。响应 JSON 路径以键或数组下标的数组表示；空数组代表整个响应。步骤可带 extract 对象，例如 {"recordId":["data","id"]}，后续通过 {{recordId}} 使用。每个可执行 case 至少一个明确断言。仅支持能由上述格式准确表达的预期；文档与项目证据均无法确定请求入口、缺少数据准备方式或断言能力时写含 id、check、title、blocked 原因的 case，不虚构可运行步骤。

渲染器产生 cases.md 与 cases.postman_collection.json。cURL 采用 POSIX shell 引号，手动运行时先替换占位符。发现派生文件被编辑时先查看差异，将用户意图同步回 cases.json，再 render。遇到不支持的手写脚本需告知差异。

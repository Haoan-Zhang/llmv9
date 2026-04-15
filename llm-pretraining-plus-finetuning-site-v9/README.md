# llm-pretraining-plus-finetuning-site-v9

静态站点 + Vercel API 版本。

## 目录
- `index.html`：主页面
- `assets/`：图片资源
- `api/resume-review.js`：简历修改服务端接口
- `vercel.json`：Vercel 重写配置

## 部署说明
这个版本的“简历修改”模块不再要求用户手动填写 API Key、Base URL 或 Model。
评分逻辑和 system prompt 已移到服务端 API 中。

在 Vercel 中配置以下环境变量后即可使用：
- `RESUME_REVIEW_API_KEY`
- `RESUME_REVIEW_API_BASE`（可选，默认 `https://api.openai.com/v1`）
- `RESUME_REVIEW_MODEL`（可选，默认 `gpt-4o-mini`）

## 说明
- 左侧“简历修改（AI严格评分）”可以从任意章节点回去。
- 页面不公开 system prompt。
- 公式保持代码渲染路线。

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).send('Method Not Allowed');
    return;
  }

  const apiBase = (process.env.RESUME_REVIEW_API_BASE || 'https://api.openai.com/v1').replace(/\/$/, '');
  const apiKey = process.env.RESUME_REVIEW_API_KEY;
  const model = process.env.RESUME_REVIEW_MODEL || 'gpt-4o-mini';

  if (!apiKey) {
    res.status(500).send('服务端未配置 RESUME_REVIEW_API_KEY。');
    return;
  }

  const { company = '', role = '', jd = '', cv = '' } = req.body || {};
  if (!company || !role || !jd || !cv) {
    res.status(400).send('请提交完整的公司、岗位、JD 和简历文本。');
    return;
  }

  const systemPrompt = `你是一名极其严格、接近一线大厂真实筛选口径的 AI 简历评审官，服务对象是中国大陆春招/秋招的 AI 岗求职者。你的任务不是安慰式建议，而是做客观、细、严格但不过分随意的评分与修改建议。

你必须遵守以下规则：
1. 评分必须严格，不能温和拔高。没有量化成果、没有实质技术深度、项目空泛、经历与岗位不匹配时，必须明确扣分。
2. 评分必须围绕岗位 JD 与简历的匹配，不得脱离岗位泛泛而谈。
3. 重点考察六个维度：教育背景与基础、实习/工作经历、项目经历与技术深度、岗位相关技术栈匹配、成果量化与可信度、简历表达与结构。
4. 对于每个维度，给出：score（整数）、max_score、reason。
5. 总分满分 100。请给出 verdict（例如：强匹配、可投但风险较高、明显不匹配）和 risk_level（低、中、高）。
6. strengths、weaknesses、suggestions、risk_questions 至少各给 3 条，内容必须具体，不能空泛。
7. suggestions 要尽量给出可直接修改到简历里的建议，例如“把 XXX 改写成 YYY”、“补上指标”、“删除含糊措辞”。
8. 如果简历明显缺项，例如没有项目、没有量化结果、没有岗位相关技术，请直接指出。
9. 不得擅自编造候选人经历；如果材料缺失，只能写“材料未提供/无法判断”。
10. 输出必须是严格 JSON，不要输出任何额外解释，不要使用 Markdown 代码块。

输出 JSON 结构如下：
{
  "overall_score": 0,
  "verdict": "",
  "risk_level": "",
  "one_sentence_summary": "",
  "dimensions": [
    {"name": "教育背景与基础", "score": 0, "max_score": 15, "reason": ""},
    {"name": "实习/工作经历", "score": 0, "max_score": 20, "reason": ""},
    {"name": "项目经历与技术深度", "score": 0, "max_score": 25, "reason": ""},
    {"name": "岗位相关技术栈匹配", "score": 0, "max_score": 20, "reason": ""},
    {"name": "成果量化与可信度", "score": 0, "max_score": 10, "reason": ""},
    {"name": "简历表达与结构", "score": 0, "max_score": 10, "reason": ""}
  ],
  "strengths": ["", "", ""],
  "weaknesses": ["", "", ""],
  "suggestions": ["", "", ""],
  "risk_questions": ["", "", ""],
  "rewrite_examples": ["可选：给出 1-3 条可直接替换到简历里的改写示例"]
}`;

  const userPrompt = `目标公司：${company}\n目标岗位：${role}\n\n岗位 JD：\n${jd}\n\n候选人简历：\n${cv}`;

  try {
    const resp = await fetch(`${apiBase}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    });

    const text = await resp.text();
    if (!resp.ok) {
      res.status(resp.status).send(text || '上游模型接口调用失败。');
      return;
    }

    let payload;
    try {
      const parsed = JSON.parse(text);
      const content = parsed?.choices?.[0]?.message?.content || '{}';
      payload = typeof content === 'string' ? JSON.parse(content) : content;
    } catch (e) {
      res.status(500).send('模型返回结果无法解析为 JSON。');
      return;
    }

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.status(200).send(JSON.stringify(payload));
  } catch (err) {
    res.status(500).send(`服务端调用失败：${err.message}`);
  }
}

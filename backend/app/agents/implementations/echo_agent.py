from __future__ import annotations

from app.agents.base import AgentRunContext, BaseAgent


class EchoAgent(BaseAgent):
  id = 'echo'
  name = 'Echo Agent'
  description = '返回输入内容，便于联调 Agent 通路。'

  def run(self, prompt: str, context: AgentRunContext) -> dict[str, str | dict[str, object]]:
    return {
      'reply': f'ECHO: {prompt}',
      'context': {
        'request_id': context.request_id,
        'metadata': context.metadata
      }
    }

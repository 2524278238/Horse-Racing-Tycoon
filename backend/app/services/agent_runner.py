from __future__ import annotations

from fastapi import HTTPException

from app.agents.base import AgentRunContext
from app.agents.registry import agent_registry
from app.models.agent import AgentInfo, AgentRunRequest, AgentRunResponse


def list_agents() -> list[AgentInfo]:
  return [AgentInfo(**agent.to_dict()) for agent in agent_registry.list()]


def run_agent(agent_id: str, payload: AgentRunRequest) -> AgentRunResponse:
  agent = agent_registry.get(agent_id)
  if not agent:
    raise HTTPException(status_code=404, detail=f'Agent not found: {agent_id}')

  context = AgentRunContext(request_id=payload.request_id, metadata=payload.metadata)
  output = agent.run(payload.prompt, context)
  return AgentRunResponse(agent_id=agent_id, output=output)

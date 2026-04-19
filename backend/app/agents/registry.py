from __future__ import annotations

from typing import Iterable

from app.agents.base import BaseAgent


class AgentRegistry:
  def __init__(self) -> None:
    self._agents: dict[str, BaseAgent] = {}

  def register(self, agent: BaseAgent) -> None:
    self._agents[agent.id] = agent

  def get(self, agent_id: str) -> BaseAgent | None:
    return self._agents.get(agent_id)

  def list(self) -> Iterable[BaseAgent]:
    return self._agents.values()


agent_registry = AgentRegistry()

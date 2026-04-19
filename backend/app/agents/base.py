from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any


@dataclass
class AgentRunContext:
  request_id: str | None = None
  metadata: dict[str, Any] = field(default_factory=dict)


class BaseAgent(ABC):
  id: str
  name: str
  description: str

  @abstractmethod
  def run(self, prompt: str, context: AgentRunContext) -> dict[str, Any]:
    raise NotImplementedError

  def to_dict(self) -> dict[str, str]:
    return {
      'id': self.id,
      'name': self.name,
      'description': self.description
    }

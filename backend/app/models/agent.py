from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class AgentInfo(BaseModel):
  id: str
  name: str
  description: str


class AgentRunRequest(BaseModel):
  prompt: str = Field(min_length=1, max_length=50000)
  request_id: str | None = None
  metadata: dict[str, Any] = Field(default_factory=dict)


class AgentRunResponse(BaseModel):
  agent_id: str
  output: dict[str, Any]

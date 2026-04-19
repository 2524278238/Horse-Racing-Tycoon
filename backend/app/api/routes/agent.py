from fastapi import APIRouter

from app.models.agent import AgentInfo, AgentRunRequest, AgentRunResponse
from app.services.agent_runner import list_agents, run_agent

router = APIRouter(prefix='/api/agents', tags=['agent'])


@router.get('', response_model=list[AgentInfo])
def get_agents() -> list[AgentInfo]:
  return list_agents()


@router.post('/{agent_id}/run', response_model=AgentRunResponse)
def run_agent_by_id(agent_id: str, payload: AgentRunRequest) -> AgentRunResponse:
  return run_agent(agent_id, payload)

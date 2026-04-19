from fastapi import APIRouter

from app.game import EventRequest, generate_event as generate_ai_event
from app.models.score import LeaderboardResponse
from app.services.leaderboard import leaderboard_service

router = APIRouter(prefix='/api', tags=['game'])


@router.get('/leaderboard', response_model=LeaderboardResponse)
def get_leaderboard() -> LeaderboardResponse:
  return leaderboard_service.get_leaderboard()


@router.post('/generate-event')
def generate_event(req: EventRequest):
  return generate_ai_event(req)

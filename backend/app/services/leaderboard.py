from app.models.score import LeaderboardResponse, ScoreItem


class LeaderboardService:
  def __init__(self) -> None:
    self._items = [
      ScoreItem(player='Alice', score=1200),
      ScoreItem(player='Bob', score=980),
      ScoreItem(player='Cathy', score=860)
    ]

  def get_leaderboard(self) -> LeaderboardResponse:
    return LeaderboardResponse(items=self._items)


leaderboard_service = LeaderboardService()

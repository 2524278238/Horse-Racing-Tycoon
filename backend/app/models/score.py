from pydantic import BaseModel


class ScoreItem(BaseModel):
  player: str
  score: int


class LeaderboardResponse(BaseModel):
  items: list[ScoreItem]

from app.agents.implementations.decision_agent import DecisionAgent
from app.agents.implementations.echo_agent import EchoAgent
from app.agents.implementations.game_hint_agent import GameHintAgent
from app.agents.implementations.popup_emotion_agent import PopupEmotionAgent
from app.agents.registry import agent_registry


_bootstrapped = False


def register_builtin_agents() -> None:
  global _bootstrapped
  if _bootstrapped:
    return

  agent_registry.register(EchoAgent())
  agent_registry.register(GameHintAgent())
  agent_registry.register(DecisionAgent())
  agent_registry.register(PopupEmotionAgent())
  _bootstrapped = True

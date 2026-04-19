from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.agents.bootstrap import register_builtin_agents
from app.api.routes.agent import router as agent_router
from app.api.routes.game import router as game_router
from app.api.routes.health import router as health_router
from app.core.config import settings

app = FastAPI(title=settings.APP_NAME, version=settings.APP_VERSION, debug=settings.DEBUG)

app.add_middleware(
  CORSMiddleware,
  allow_origins=settings.CORS_ORIGINS,
  allow_credentials=True,
  allow_methods=['*'],
  allow_headers=['*']
)

register_builtin_agents()

app.include_router(health_router)
app.include_router(game_router)
app.include_router(agent_router)


@app.get('/')
def root() -> dict[str, str]:
  return {'message': 'Horse Game API is running'}

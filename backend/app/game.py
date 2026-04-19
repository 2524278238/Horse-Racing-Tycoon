from fastapi import APIRouter
from pydantic import BaseModel
import json
import urllib.request
import os
import random

from app.models.score import LeaderboardResponse
from app.services.leaderboard import leaderboard_service

router = APIRouter(prefix='/api', tags=['game'])

class EventRequest(BaseModel):
  type: str
  event_logs: list[str] = []
  player_buildings: list[str] = []

def get_deepseek_key():
  key = os.getenv("deepseek-key")
  if key:
    return key
  env_paths = [
    os.path.join(os.path.dirname(__file__), "..", "..", ".env"),
    os.path.join(os.path.dirname(__file__), ".env"),
  ]
  for env_path in env_paths:
    try:
      with open(env_path, "r", encoding="utf-8") as f:
        for line in f:
          if line.startswith("deepseek-key="):
            return line.strip().split("=", 1)[1]
    except Exception:
      pass
  return ""

def build_prompt(event_type: str, event_logs: list[str], player_buildings: list[str]) -> str:
  base_instruction = "你是一个创意游戏事件设计师。请为“赛马大富翁”生成一个特殊事件，必须严格输出纯JSON对象，不能包含任何markdown格式或额外文字。"
  
  styles = ['离奇曲折', '抽象荒诞', '狗血离奇', '感人至深', '智谋对决', '冲动冒险', '神秘悬疑', '讽刺幽默']
  chosen_style = random.choice(styles)
  style_hint = f"\n\n事件叙事风格要求：本次事件必须采用「{chosen_style}」的风格来叙述，事件描述要有这种风格的独特韵味。"
  
  context = ""
  if event_logs:
    logs_text = "；".join(event_logs[:20])
    context += f"\n\n本局最新事件日志（供参考）：{logs_text}"
  if player_buildings:
    buildings_text = "、".join(player_buildings) if player_buildings else "无"
    context += f"\n玩家当前拥有的建筑：{buildings_text}。设计事件时可考虑玩家已有资产，使事件更具代入感。"
  
  if event_type == 'disaster':
    return f"""{base_instruction}{style_hint}{context}

要求：生成一个纯负面（灾祸）事件。
- 事件描述要符合赛马大富翁主题，有戏剧性
- 不能出现触发条件字段
- 结算结果必须是负面效果，从以下格式二选一：
  1. 属性惩罚：{{"属性类型": "金币|速度|耐力|颜值", "数值": 正整数, "方向": "-"}}
  2. 失去建筑：{{"建筑名称": "跑马场|收费站|育马场|俱乐部|法务部|赌马摊|占卜屋"}}

示例格式：
{{"事件描述": "赛马突发疫情，驯养费用激增，损失惨重。", "结算结果": {{"属性类型": "金币", "数值": 1500, "方向": "-"}}}}"""

  if event_type == 'crisis':
    return f"""{base_instruction}{style_hint}{context}

要求：生成一个危中有机（危机）事件。
- 事件描述要体现"挑战与机遇并存"的戏剧性
- 必须提供触发条件，从以下格式二选一：
  1. 属性满足型：{{"属性类型": "金币|速度|耐力|颜值", "阈值": 整数, "方向": ">|<"}}
  2. 建筑满足类：{{"建筑名称": "跑马场|收费站|育马场|俱乐部|法务部|赌马摊|占卜屋", "x": true|false}}
  注意：x=true表示玩家拥有该建筑，x=false表示玩家不拥有该建筑
- 必须提供结算结果（满足条件时的奖励）和未满足结算结果（不满足条件时的惩罚）
- 结算结果和未满足结算结果格式相同，从以下格式二选一：
  1. 属性变化：{{"属性类型": "金币|速度|耐力|颜值", "数值": 正整数, "方向": "+|-"}}
  2. 失去建筑：{{"建筑名称": "跑马场|收费站|育马场|俱乐部|法务部|赌马摊|占卜屋"}}
- 阈值设置要合理，建议金币在1000~3000，属性在50~80之间

示例格式：
{{"事件描述": "神秘赞助商出现，愿意投资有慧眼的玩家。", "触发条件": {{"属性类型": "金币", "阈值": 2000, "方向": ">"}}, "结算结果": {{"属性类型": "速度", "数值": 8, "方向": "+"}}, "未满足结算结果": {{"属性类型": "金币", "数值": 400, "方向": "-"}}}}"""

  return f"""{base_instruction}{style_hint}{context}

要求：生成一个纯正面（幸运）事件。
- 事件描述要体现好运、惊喜的感觉
- 不能出现触发条件字段
- 结算结果必须是正面效果，从以下格式二选一：
  1. 属性提升：{{"属性类型": "金币|速度|耐力|颜值", "数值": 正整数, "方向": "+"}}
  2. 特殊效果（如额外步数）请用金币或属性形式表现
- 奖励数值建议适中，金币500~2000，属性+2~+8

示例格式：
{{"事件描述": "马主举办庆典，路上撒满了金币！", "结算结果": {{"属性类型": "金币", "数值": 1200, "方向": "+"}}}}"""

@router.post('/generate-event')
def generate_event(req: EventRequest):
  event_types = {
    'disaster': '灾祸：纯负面事件',
    'crisis': '危机：危中有机，满足一定条件可获得奖励，未满足则惩罚',
    'lucky': '幸运：纯正面事件'
  }

  prompt = build_prompt(req.type, req.event_logs, req.player_buildings)

  api_key = get_deepseek_key()
  if not api_key:
    return {"error": "DeepSeek API key not found"}

  url = "https://api.deepseek.com/chat/completions"
  headers = {
      "Content-Type": "application/json",
      "Authorization": f"Bearer {api_key}"
  }
  data = {
      "model": "deepseek-chat",
      "messages": [
          {"role": "system", "content": "You are a creative game event designer. You must output ONLY valid JSON without any markdown formatting."},
          {"role": "user", "content": prompt}
      ],
      "response_format": {"type": "json_object"}
  }
  
  req_obj = urllib.request.Request(url, json.dumps(data).encode("utf-8"), headers=headers)
  try:
      with urllib.request.urlopen(req_obj, timeout=30) as response:
          result = json.loads(response.read().decode("utf-8"))
          return json.loads(result["choices"][0]["message"]["content"])
  except Exception as e:
      print(f"DeepSeek API error: {e}")
      # Fallback events in case of API failure
      if req.type == 'disaster':
        return {"事件描述": "马匹突然生病，速度下降。", "结算结果": {"属性类型": "速度", "数值": 5, "方向": "-"}}
      elif req.type == 'crisis':
        return {"事件描述": "遇到神秘商人，如果有足够的金币可以获得速度提升。", "触发条件": {"属性类型": "金币", "阈值": 2000, "方向": ">"}, "结算结果": {"属性类型": "速度", "数值": 5, "方向": "+"}, "未满足结算结果": {"属性类型": "金币", "数值": 500, "方向": "-"}}
      else:
        return {"事件描述": "捡到一个装满金币的钱袋。", "结算结果": {"属性类型": "金币", "数值": 1000, "方向": "+"}}

@router.get('/leaderboard', response_model=LeaderboardResponse)
def get_leaderboard() -> LeaderboardResponse:
  return leaderboard_service.get_leaderboard()

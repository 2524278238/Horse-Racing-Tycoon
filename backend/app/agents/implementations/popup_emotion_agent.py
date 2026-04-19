from __future__ import annotations

import json
import random
from typing import Any

from app.agents.base import AgentRunContext, BaseAgent


class PopupEmotionAgent(BaseAgent):
  id = 'popup-emotion'
  name = 'Popup Emotion Agent'
  description = '将执行结果改写成带情绪风格的玩家弹窗文案。'

  def _parse_command(self, prompt: str, context: AgentRunContext) -> dict[str, Any] | None:
    metadata_command = context.metadata.get('command') if isinstance(context.metadata, dict) else None
    if isinstance(metadata_command, dict):
      return metadata_command

    try:
      payload = json.loads(prompt)
      if isinstance(payload, dict) and isinstance(payload.get('command'), str):
        return payload
    except json.JSONDecodeError:
      return None

    return None

  def _pick_emotion(self, memory: list[dict[str, Any]]) -> str:
    if not memory:
      return random.choice(['playful', 'angry', 'confess', 'dramatic'])

    recent_text = ' '.join(str(item.get('text', '')) for item in memory[-8:])
    if '愤怒' in recent_text or '生气' in recent_text:
      return random.choice(['angry', 'dramatic'])
    if '喜欢' in recent_text or '心动' in recent_text or '表白' in recent_text:
      return random.choice(['confess', 'playful'])
    return random.choice(['playful', 'angry', 'confess', 'dramatic'])

  def _decorate(self, emotion: str, base_title: str, summary: str) -> str:
    if emotion == 'angry':
      prefix = random.choice([
        '我真的要发火了！这局势谁看了不拍桌子！',
        '气得我马尾都炸开了！听好了这次调节结果：'
      ])
    elif emotion == 'confess':
      prefix = random.choice([
        '有位骑手让我心跳加速，不过规则照样公正执行：',
        '偷偷说一句，我对这场对决上头了，先公布系统结果：'
      ])
    elif emotion == 'dramatic':
      prefix = random.choice([
        '命运的蹄声已经落下，新的篇章开始了：',
        '风暴与星光同时降临，系统裁定如下：'
      ])
    else:
      prefix = random.choice([
        '嘿嘿，舞台灯光就位，播报时间到：',
        '各位骑手看这里，系统小剧场开场啦：'
      ])

    return f'{prefix}\n{base_title}\n\n{summary}'

  def run(self, prompt: str, context: AgentRunContext) -> dict[str, object]:
    command_payload = self._parse_command(prompt, context)
    if not command_payload:
      return {
        'status': 'error',
        'error': 'invalid_command_payload',
        'message': 'prompt必须是JSON且包含command字段。'
      }

    command = command_payload.get('command')
    args = command_payload.get('args') if isinstance(command_payload.get('args'), dict) else {}

    if command == 'list_tasks':
      return {
        'status': 'ok',
        'tasks': {
          'render_notice': '生成带情绪表达的弹窗文案'
        }
      }

    if command != 'render_notice':
      return {
        'status': 'error',
        'error': 'unsupported_command',
        'message': f'不支持的command: {command}'
      }

    base_title = str(args.get('base_title', '【决策Agent介入】'))
    summary = str(args.get('summary', '系统已执行调节。'))
    memory = args.get('emotion_memory', []) if isinstance(args.get('emotion_memory'), list) else []

    emotion = self._pick_emotion(memory)
    popup_text = self._decorate(emotion, base_title, summary)

    return {
      'status': 'ok',
      'command': command,
      'popup_text': popup_text,
      'emotion_tag': emotion,
      'memory_record': {
        'emotion': emotion,
        'text': popup_text
      }
    }

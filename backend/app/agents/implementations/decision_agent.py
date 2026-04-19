from __future__ import annotations

import json
import random
from typing import Any

from app.agents.base import AgentRunContext, BaseAgent


class DecisionAgent(BaseAgent):
  id = 'decision-orchestrator'
  name = 'Decision Orchestrator Agent'
  description = '每5轮根据玩家态势输出可执行调节JSON。'

  EXECUTION_AGENT_CAPABILITIES = {
    'agent_id': 'game-hint',
    'core_command': 'generate_event',
    'category_mapping': {
      0: '灾祸事件(高压惩罚/可destroy)',
      1: '危机事件(条件判定对赌)',
      2: '幸运事件(增益/可protect)'
    },
    'json_protocol': [
      'category_id', 'title', 'description', 'logic_type',
      'condition', 'result_success', 'result_failure', 'world_effect'
    ]
  }

  SYSTEM_PROMPT = (
    '你是赛马大富翁的局势调节决策Agent。\n'
    '你必须根据局势做平衡或偏置调节，并输出前端可执行JSON。\n'
    '你可调用执行Agent能力：' + json.dumps(EXECUTION_AGENT_CAPABILITIES, ensure_ascii=False)
  )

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

  def _build_player_view(self, players: list[dict[str, Any]]) -> list[dict[str, Any]]:
    normalized: list[dict[str, Any]] = []
    for index, player in enumerate(players):
      gold = int(player.get('gold', 0))
      normalized.append({
        'index': index,
        'name': str(player.get('name', f'玩家{index + 1}')),
        'gold': gold,
        'stats': player.get('stats', {}),
        'position': int(player.get('position', 0))
      })
    return normalized

  def _build_rebalance_actions(self, players: list[dict[str, Any]]) -> tuple[str, list[dict[str, Any]]]:
    if len(players) < 2:
      return '玩家数量不足，跳过调节。', []

    sorted_players = sorted(players, key=lambda item: item['gold'])
    poorest = sorted_players[0]
    richest = sorted_players[-1]
    gap = richest['gold'] - poorest['gold']

    actions: list[dict[str, Any]] = []
    if gap >= 3000:
      transfer_amount = max(800, min(2800, gap // 3))
      actions.append({
        'type': 'transfer_gold',
        'from_player_index': richest['index'],
        'to_player_index': poorest['index'],
        'amount': transfer_amount,
        'reason': '劫富济贫，缩小金币差距'
      })

    actions.append({
      'type': 'adjust_stat',
      'player_index': poorest['index'],
      'stat': 'stamina',
      'delta': 6,
      'reason': '阶段平衡补偿'
    })

    if random.random() < 0.55:
      actions.append({
        'type': 'invoke_execution_agent',
        'target_player_index': richest['index'],
        'category_id': 1,
        'reason': '对领先者施加危机挑战'
      })

    announcement = '局势调节启动：已执行阶段平衡干预。'
    return announcement, actions

  def _build_favor_actions(self, players: list[dict[str, Any]]) -> tuple[str, list[dict[str, Any]]]:
    if not players:
      return '玩家数量不足，跳过偏置。', []

    favored = random.choice(players)
    actions: list[dict[str, Any]] = [
      {
        'type': 'adjust_stat',
        'player_index': favored['index'],
        'stat': random.choice(['speed', 'charm']),
        'delta': 8,
        'reason': '战略扶持加成'
      },
      {
        'type': 'grant_protection',
        'player_index': favored['index'],
        'target_range': 'self',
        'reason': '获得1轮建筑保护'
      },
      {
        'type': 'invoke_execution_agent',
        'target_player_index': favored['index'],
        'category_id': 2,
        'reason': '触发阶段奖励事件'
      }
    ]

    announcement = '风向调节启动：已执行阶段扶持策略。'
    return announcement, actions

  def _pick_mode(self, emotion_memory: list[dict[str, Any]]) -> str:
    if not emotion_memory:
      return 'rebalance' if random.random() < 0.65 else 'favor'

    recent_text = ' '.join(str(item.get('text', '')) for item in emotion_memory[-10:])
    if '愤怒' in recent_text or '发火' in recent_text or '风暴' in recent_text:
      return 'rebalance' if random.random() < 0.85 else 'favor'
    if '喜欢' in recent_text or '心动' in recent_text or '撒娇' in recent_text or '表白' in recent_text:
      return 'favor' if random.random() < 0.8 else 'rebalance'

    return 'rebalance' if random.random() < 0.65 else 'favor'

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
          'rebalance_game': '根据玩家数据和最近日志输出调节动作',
          'get_system_prompt': '返回决策Agent系统提示词与执行Agent能力'
        },
        'execution_agent_capabilities': self.EXECUTION_AGENT_CAPABILITIES
      }

    if command == 'get_system_prompt':
      return {
        'status': 'ok',
        'system_prompt': self.SYSTEM_PROMPT,
        'execution_agent_capabilities': self.EXECUTION_AGENT_CAPABILITIES
      }

    if command != 'rebalance_game':
      return {
        'status': 'error',
        'error': 'unsupported_command',
        'message': f'不支持的command: {command}'
      }

    round_no = int(args.get('round', 1))
    players = self._build_player_view(args.get('players', []) if isinstance(args.get('players'), list) else [])
    recent_logs = args.get('recent_logs', []) if isinstance(args.get('recent_logs'), list) else []
    popup_emotion_memory = args.get('popup_emotion_memory', []) if isinstance(args.get('popup_emotion_memory'), list) else []

    mode = self._pick_mode(popup_emotion_memory)
    if mode == 'rebalance':
      announcement, actions = self._build_rebalance_actions(players)
    else:
      announcement, actions = self._build_favor_actions(players)

    return {
      'status': 'ok',
      'command': command,
      'decision': {
        'round': round_no,
        'mode': mode,
        'announcement': announcement,
        'actions': actions,
        'based_on_log_count': len(recent_logs),
        'based_on_emotion_memory_count': len(popup_emotion_memory)
      },
      'system_prompt_used': self.SYSTEM_PROMPT,
      'execution_agent_capabilities': self.EXECUTION_AGENT_CAPABILITIES
    }

from __future__ import annotations

import json
import random
from typing import Any

from app.agents.base import AgentRunContext, BaseAgent


class GameHintAgent(BaseAgent):
  id = 'game-hint'
  name = 'Instruction Exec Agent'
  description = '仅执行结构化指令，不做开放式文本生成。'

  SUPPORTED_COMMANDS = {
    'list_tasks': '列出Agent可执行任务',
    'generate_event': '按category_id生成统一协议事件',
    'normalize_event': '标准化并补全统一协议事件字段',
    'validate_event': '校验统一协议事件是否合法',
    'get_prompt_template': '返回系统规则+分类提示模板+JSON协议模板',
    'evaluate_condition': '按条件表达式判断是否达标'
  }

  SYSTEM_RULES = (
    '你正在为《赛马大富翁》生成逻辑数据。地图共30格。\n'
    '建筑列表：跑马场(4000)、收费站(3000)、育马场(6000)、俱乐部(4000)、法务部(8000)、赌马摊(2000)、占卜屋(4000)。\n'
    '范围定义：self(当前格), range_3(前后及自身共3格), all(全地图)。\n'
    '摧毁判定：destroy 动作会移除地块上的建筑对象，将其恢复为空地。\n'
    '特别注意：幽冥灵马对所有 result_failure 和 destroy 效果具有反转/转化逻辑。'
  )

  CATEGORY_PROMPTS = {
    0: '灾祸事件：负面或毁灭性，允许destroy并强调惩罚强度。',
    1: '危机事件：有条件判定，成功失败奖惩对等。',
    2: '幸运事件：纯正向，允许protect或资产增强。'
  }

  PROTOCOL_TEMPLATE = {
    'category_id': 0,
    'title': '事件名称',
    'description': '文案内容',
    'logic_type': 'attribute',
    'condition': {
      'target': 'speed',
      'threshold': 80,
      'direction': '>'
    },
    'result_success': {'type': 'gold', 'value': 2000, 'direction': '+'},
    'result_failure': {'type': 'gold', 'value': 2000, 'direction': '-'},
    'world_effect': {
      'action': 'none',
      'target_range': 'self',
      'target_type': 'owner_all',
      'target_detail': None
    }
  }

  def _build_disaster_event(self) -> dict[str, object]:
    events = [
      {
        'title': '违章建筑清算',
        'description': '法务部突击审查，附近3格违规建筑面临清除。',
        'logic_type': 'building',
        'condition': {'target': None, 'threshold': None, 'direction': None},
        'result_success': {'type': 'gold', 'value': 0, 'direction': '+'},
        'result_failure': {'type': 'gold', 'value': 2200, 'direction': '-'},
        'world_effect': {
          'action': 'destroy',
          'target_range': 'range_3',
          'target_type': 'other_all',
          'target_detail': None
        }
      },
      {
        'title': '烈焰仓库失火',
        'description': '马政仓储区起火，波及收费体系。',
        'logic_type': 'attribute',
        'condition': {'target': 'stamina', 'threshold': 82, 'direction': '>'},
        'result_success': {'type': 'gold', 'value': 1200, 'direction': '-'},
        'result_failure': {'type': 'stamina', 'value': 12, 'direction': '-'},
        'world_effect': {
          'action': 'destroy',
          'target_range': 'self',
          'target_type': 'specified_type',
          'target_detail': '收费站'
        }
      }
    ]
    return random.choice(events)

  def _build_crisis_event(self) -> dict[str, object]:
    events = [
      {
        'title': '泥沼生死时速',
        'description': '赛道泥石流逼近，速度不足将遭受重创。',
        'logic_type': 'attribute',
        'condition': {'target': 'speed', 'threshold': 90, 'direction': '>'},
        'result_success': {'type': 'gold', 'value': 2400, 'direction': '+'},
        'result_failure': {'type': 'gold', 'value': 2400, 'direction': '-'},
        'world_effect': {
          'action': 'destroy',
          'target_range': 'self',
          'target_type': 'owner_all',
          'target_detail': None
        }
      },
      {
        'title': '审计风暴',
        'description': '耐力达标可稳住资金链，否则装备折损。',
        'logic_type': 'attribute',
        'condition': {'target': 'stamina', 'threshold': 80, 'direction': '>'},
        'result_success': {'type': 'charm', 'value': 10, 'direction': '+'},
        'result_failure': {'type': 'stamina', 'value': 10, 'direction': '-'},
        'world_effect': {
          'action': 'none',
          'target_range': 'self',
          'target_type': 'owner_all',
          'target_detail': None
        }
      }
    ]
    return random.choice(events)

  def _build_lucky_event(self) -> dict[str, object]:
    events = [
      {
        'title': '地产大亨的青睐',
        'description': '你的赛马经营获得投资，资产获得保护。',
        'logic_type': 'map',
        'condition': {'target': None, 'threshold': None, 'direction': None},
        'result_success': {'type': 'gold', 'value': 3000, 'direction': '+'},
        'result_failure': {'type': 'gold', 'value': 0, 'direction': '+'},
        'world_effect': {
          'action': 'protect',
          'target_range': 'range_3',
          'target_type': 'owner_all',
          'target_detail': None
        }
      },
      {
        'title': '名驹觉醒',
        'description': '神秘马政基金注资，属性全面强化。',
        'logic_type': 'attribute',
        'condition': {'target': None, 'threshold': None, 'direction': None},
        'result_success': {'type': 'charm', 'value': 15, 'direction': '+'},
        'result_failure': {'type': 'gold', 'value': 0, 'direction': '+'},
        'world_effect': {
          'action': 'none',
          'target_range': 'self',
          'target_type': 'owner_all',
          'target_detail': None
        }
      }
    ]
    return random.choice(events)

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

  def _normalize_event(self, raw_event: dict[str, Any], fallback_category: int = 1) -> dict[str, Any]:
    event = {
      'category_id': int(raw_event.get('category_id', fallback_category)),
      'title': str(raw_event.get('title', '匿名事件')),
      'description': str(raw_event.get('description', '')),
      'logic_type': str(raw_event.get('logic_type', 'none')),
      'condition': raw_event.get('condition') if isinstance(raw_event.get('condition'), dict) else {
        'target': None,
        'threshold': None,
        'direction': None
      },
      'result_success': raw_event.get('result_success') if isinstance(raw_event.get('result_success'), dict) else {
        'type': 'gold',
        'value': 0,
        'direction': '+'
      },
      'result_failure': raw_event.get('result_failure') if isinstance(raw_event.get('result_failure'), dict) else {
        'type': 'gold',
        'value': 0,
        'direction': '-'
      },
      'world_effect': raw_event.get('world_effect') if isinstance(raw_event.get('world_effect'), dict) else {
        'action': 'none',
        'target_range': 'self',
        'target_type': 'owner_all',
        'target_detail': None
      }
    }
    return event

  def _validate_event(self, event: dict[str, Any]) -> tuple[bool, list[str]]:
    errors: list[str] = []

    if event.get('category_id') not in (0, 1, 2):
      errors.append('category_id 必须是 0/1/2')

    world_effect = event.get('world_effect', {})
    if world_effect.get('action') not in ('destroy', 'protect', 'none'):
      errors.append('world_effect.action 必须是 destroy/protect/none')
    if world_effect.get('target_range') not in ('self', 'range_3', 'all'):
      errors.append('world_effect.target_range 必须是 self/range_3/all')
    if world_effect.get('target_type') not in ('owner_all', 'specified_type', 'other_all'):
      errors.append('world_effect.target_type 必须是 owner_all/specified_type/other_all')

    for key in ('result_success', 'result_failure'):
      result = event.get(key, {})
      if result.get('direction') not in ('+', '-'):
        errors.append(f'{key}.direction 必须是 + 或 -')
      try:
        int(result.get('value', 0))
      except (TypeError, ValueError):
        errors.append(f'{key}.value 必须是整数')

    return len(errors) == 0, errors

  def _evaluate_condition(self, args: dict[str, Any]) -> dict[str, Any]:
    condition = args.get('condition', {}) if isinstance(args.get('condition'), dict) else {}
    player = args.get('player', {}) if isinstance(args.get('player'), dict) else {}
    stats = player.get('stats', {}) if isinstance(player.get('stats'), dict) else {}
    gold = int(player.get('gold', 0))

    target = condition.get('target')
    threshold = condition.get('threshold')
    direction = condition.get('direction')

    if target is None or threshold is None or direction is None:
      return {'pass': True, 'reason': 'condition为空，默认通过'}

    if target in ('speed', 'stamina', 'charm'):
      current = int(stats.get(target, 0))
    elif target == 'gold':
      current = gold
    else:
      return {'pass': False, 'reason': f'不支持的target: {target}'}

    threshold_value = int(threshold)
    if direction == '>':
      result = current > threshold_value
    elif direction == '<':
      result = current < threshold_value
    elif direction == '==':
      result = current == threshold_value
    else:
      return {'pass': False, 'reason': f'不支持的direction: {direction}'}

    return {
      'pass': result,
      'left': current,
      'operator': direction,
      'right': threshold_value
    }

  def run(self, prompt: str, context: AgentRunContext) -> dict[str, object]:
    command_payload = self._parse_command(prompt, context)
    if not command_payload:
      return {
        'status': 'error',
        'error': 'invalid_command_payload',
        'message': 'prompt必须是JSON且包含command字段。',
        'supported_commands': self.SUPPORTED_COMMANDS
      }

    command = command_payload.get('command')
    args = command_payload.get('args') if isinstance(command_payload.get('args'), dict) else {}

    if command == 'list_tasks':
      return {
        'status': 'ok',
        'command': command,
        'tasks': self.SUPPORTED_COMMANDS
      }

    if command == 'generate_event':
      category_id = int(args.get('category_id', 1))
      if category_id == 0:
        generated = self._build_disaster_event()
      elif category_id == 2:
        generated = self._build_lucky_event()
      else:
        generated = self._build_crisis_event()

      protocol_event = self._normalize_event({'category_id': category_id, **generated}, fallback_category=category_id)
      return {
        'status': 'ok',
        'command': command,
        'protocol_event': protocol_event
      }

    if command == 'normalize_event':
      raw_event = args.get('event') if isinstance(args.get('event'), dict) else {}
      normalized = self._normalize_event(raw_event)
      return {
        'status': 'ok',
        'command': command,
        'protocol_event': normalized
      }

    if command == 'validate_event':
      raw_event = args.get('event') if isinstance(args.get('event'), dict) else {}
      normalized = self._normalize_event(raw_event)
      valid, errors = self._validate_event(normalized)
      return {
        'status': 'ok',
        'command': command,
        'valid': valid,
        'errors': errors,
        'protocol_event': normalized
      }

    if command == 'get_prompt_template':
      category_id = int(args.get('category_id', 1))
      return {
        'status': 'ok',
        'command': command,
        'system_rules': self.SYSTEM_RULES,
        'category_prompt': self.CATEGORY_PROMPTS.get(category_id, self.CATEGORY_PROMPTS[1]),
        'json_template': self.PROTOCOL_TEMPLATE
      }

    if command == 'evaluate_condition':
      result = self._evaluate_condition(args)
      return {
        'status': 'ok',
        'command': command,
        'result': result
      }

    return {
      'status': 'error',
      'error': 'unsupported_command',
      'message': f'不支持的command: {command}',
      'supported_commands': self.SUPPORTED_COMMANDS
    }

# 赛马大富翁 Web 前端设计方案

## 项目目标
打造一个网页端赛马主题大富翁游戏，中心区域为动态地图，玩家掷骰子移动，落点触发奇遇事件。

---

## 一、技术栈建议

```text
Next.js / React
Tailwind CSS
Framer Motion（动画）
Zustand（状态管理）
Howler.js（音效）
```

---

## 二、页面结构

```html
<div class="app">
  <header>顶部信息栏</header>
  <main>
    <aside>玩家信息</aside>
    <section>地图区域</section>
    <aside>事件日志</aside>
  </main>
  <footer>操作栏</footer>
</div>
```

---

## 三、地图区域设计（核心）

## 中间 div 容器

```html
<div class="board-wrapper">
  <div class="board-grid"></div>
</div>
```

## 推荐布局
- 中央固定区域：赛马场草坪 / 当前回合 / 奖杯
- 外围一圈：36~40 格地图格子
- 玩家棋子沿外围移动

---

## 四、地图实现方案（推荐）

## 方案 A：CSS Grid
适合规则方形地图。

```css
.board-grid {
  display:grid;
  grid-template-columns:repeat(10, 1fr);
  grid-template-rows:repeat(10, 1fr);
}
```

## 方案 B：绝对定位（推荐）
适合椭圆赛道地图。

通过 JS 计算每个格子坐标：

```js
x = centerX + radiusX * Math.cos(angle)
y = centerY + radiusY * Math.sin(angle)
```

---

## 五、地图视觉风格

## 配色
```text
草地绿 #4CAF50
赛道棕 #9C6B30
黄金边框 #FFD700
木牌白 #FFF4D6
危险红 #E74C3C
神秘紫 #8E44AD
```

## UI 风格
- 欧式皇家赛马场
- 木质牌面 + 金边按钮
- 卡通 3D 棋盘风格
- 高饱和手游质感

---

## 六、地图格子数据结构

```js
const tiles = [
 {id:0, type:'start', name:'起跑门'},
 {id:1, type:'event', name:'幸运草原'},
 {id:2, type:'shop', name:'装备商店'},
 {id:3, type:'trap', name:'泥地'},
]
```

字段说明：
- id：格子编号
- type：格子类型
- name：显示名称
- reward：奖励参数（可选）
- effect：事件函数（可选）

---

## 七、玩家移动系统

## 流程
1. 点击掷骰子
2. 随机 1~6 点
3. 棋子逐格移动
4. 到达目标格子触发事件

```js
async function move(step){
 for(let i=0;i<step;i++){
   player.pos++
   await sleep(300)
 }
 triggerTile(player.pos)
}
```

---

## 八、奇遇触发系统

```js
function triggerTile(pos){
 const tile = tiles[pos]
 switch(tile.type){
   case 'event': openRandomEvent(); break;
   case 'shop': openShop(); break;
   case 'trap': loseGold(); break;
 }
}
```

## 事件池示例
- 获得金币 +300
- 马匹训练成功，速度+1
- 被绊倒，停一回合
- 神秘赞助商奖励道具
- 直达前方3格

---

## 九、组件拆分（React）

```text
<GamePage />
 ├─ <TopBar />
 ├─ <BoardMap />
 │   ├─ <Tile />
 │   └─ <PlayerToken />
 ├─ <DicePanel />
 ├─ <PlayerInfo />
 └─ <EventModal />
```

---

## 十、动画设计

## 棋子移动
- translate 位移动画
- 每格跳跃一次

## 格子触发
- 发光描边
- 粒子爆闪
- 弹窗出现

## 推荐库
```text
Framer Motion
GSAP（高级动效）
```

---

## 十一、响应式适配

## PC 端
- 地图居中 900px~1200px

## 移动端
- 地图缩放
- 玩家信息改为抽屉栏
- 底部固定操作按钮

---

## 十二、性能建议

- 地图格子 memo 缓存
- 动画使用 transform
- 音效懒加载
- 状态集中管理避免重复渲染

---

## 十三、后续扩展

- 多人在线房间
- AI 对手
- 马匹养成系统
- 排行榜
- NFT 马匹皮肤（可选）
- 赛季通行证（商业化）

---

## 十四、开发优先级（建议）

### 第一阶段 MVP
- 地图显示
- 掷骰子移动
- 事件触发
- 单人模式

### 第二阶段
- 商店系统
n- 道具系统
- 音效动画

### 第三阶段
- 多人联机
- 排名系统

---

## 十五、最终目标体验

用户打开网页后：
1. 进入皇家赛马场棋盘
2. 掷骰子前进
3. 每一步都有反馈
4. 奇遇频繁，爽感强
5. 一局 5~10 分钟，高复玩率

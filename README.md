# DLMTP HTML

解压整个文件夹，用支持 WebGL 的浏览器打开 `index.html`。保留 `lib/` 和 `assets/` 的相对路径，无需安装 Unity 或 Node.js。

## 开场设置

- 左侧引导线按钮控制引导框、虚线和触发提示。关卡需先配置 `guide`。如需默认隐藏可设 `guideVisible: false`，玩家仍可手动开启。
- 底部左右箭头即时切换「中／高／好高」。中档关闭阴影和后处理，高档开启阴影，好高档开启阴影和后处理。关卡仍可通过 `shadow: false` 或 `postFX: false` 关闭对应效果。
- 喇叭用于静音和恢复声音。开跑时，引导线和喇叭向左滑出，画质面板向下滑出。浏览器拦截音乐时可点击喇叭重试。死亡后音乐按 10 秒线性淡出，通关后最多用 10 秒淡出，重开或复活会清除上次淡出。

## AI 制作新关卡时必须遵守

**引导线只负责显示，严禁修改玩家位置。** 引导框、虚线和黄色触发贴图只能读取玩家状态。玩家点击时，线必须从当时的实际位置转向。无论早按、准时还是晚按，都不得吸附到引导框、回到预设拐点、重置线头、补偿位移或自动纠偏。开关引导线不得改变相同输入下的玩家轨迹。

> **严禁修改皮肤相关内容**：迁移 Unity 项目或制作新关卡时，**禁止修改、删减、重编号或覆盖任何皮肤与头饰相关文件及逻辑**，包括：
> - `assets/skins.js`、`assets/motion.js`、`assets/skinfx.js`
> - `lib/skins.js`、`lib/rig.js`、`lib/skin-effects.js`、`lib/wardrobe.js`、`lib/wardrobe.css`
> - 皮肤编号（`0–23`）、头饰编号（`0–2`）、换装界面、实时预览、拖尾、粒子、专属音效以及以 `dlmtp.skin.v2` 为前缀的关卡存档键。
>
> 如需为关卡指定默认皮肤或头饰，**仅**在 `level.js` 的 `world` 中配置 `skin` / `hat` 字段，不要在 `level.js` 或额外脚本中覆写皮肤系统。

- 制作其他关卡时，复制工程后仅编辑副本的 `level.js`，按需新增本关资源。禁止修改或绕过玩家移动、输入、转向、速度、重力、线身、碰撞和死亡逻辑。
- 禁止修改钻石、皇冠、水晶等物件的拾取、计数、特效、存档、复活和结算逻辑。不得改写共享脚本或通过额外脚本覆盖运行时行为。
- 出现偏移、漏拾取或无法通关时，先检查关卡数据中的转向时间、道路宽度、物件和引导框位置。需要修改引擎时，先说明原因并取得用户明确授权。

## 皮肤与头饰

开局前点击玩家旁边带旋转方块的白框。方框与玩家中心处于同一世界高度，点击区域随相机投影更新。列表展开时镜头会轻微拉近。菱形列表中心与玩家投影对齐，选中项整格隐藏，只显示场景实体。下方卡片展示当前模型、名称和装备状态。点选、左右滑动、滚轮或方向键都会直接换装并保存，不用再次确认。点击“头饰”切换到头饰列表，点击“皮肤”返回。点空白处、关闭键或按 Esc 收起，收起后再点击场景开始。开跑后和检查点续玩时不显示入口。

- 共 24 款皮肤，包含圣诞帽与新春元宝帽两款头饰。切换到不支持当前头饰的皮肤时会暂时隐藏头饰，换回兼容皮肤后自动恢复。选择“无头饰”会清除本关的佩戴偏好。关卡可在 `level.js` 的 `world` 内指定 `skin: 1, hat: 1` 作为首次进入的默认搭配。头饰 `0` 为无、`1` 为圣诞帽、`2` 为新春元宝帽。
- 浏览器按 `level.js` 的 `title` 分别保存皮肤、头饰、皮肤入口红点、引导线和静音设置。复制工程制作新关时为 `title` 填写新关卡名。同一站点下相同的标题会读到同一份存档，改名后使用新存档。已有的全局皮肤存档不会导入。
- 皮肤编号从 `0` 开始连续编排，如下：

| 编号 | 皮肤 | 编号 | 皮肤 | 编号 | 皮肤 |
|---|---|---|---|---|---|
| 0 | 普通 | 1 | 耳机 | 2 | 纸片 |
| 3 | 宙斯 | 4 | 太空舱 | 5 | 石笋 |
| 6 | 混沌 | 7 | 山脉 | 8 | 果冻 |
| 9 | 雪球 | 10 | 毛笔 | 11 | 气球 |
| 12 | 筋斗云 | 13 | 光 | 14 | 魔力女巫 |
| 15 | 蛇 | 16 | 小虫虫 | 17 | 箭头 |
| 18 | 火焰之球 | 19 | 多米诺骨牌 | 20 | 小丑 |
| 21 | 魔法披风 | 22 | 炸弹骷髅 | 23 | 机器人 |

- 在 `world.env.line` 设置 Player 颜色，例如 `env: {line: "#16ca92"}`。可染色部位、相应粒子和列表预览共用该颜色。光的头部和尾迹跟随 Player，筋斗云保持白色。灯光、雾和混合方式会影响最终画面。
- 普通和耳机使用方块线身，撞墙生成通用碎块。宙斯使用独立窄线，转角按线宽裁切。其余皮肤使用各自的角色、粒子或尾迹。
- 毛笔在地面留下墨迹，悬空后落地重新起笔。多米诺骨牌按生成时的朝向放置。魔力女巫在拾取、失败和通关时使用专属音效，其余皮肤使用共用音效。
- 纸片、山脉、石笋等立体粒子参与阴影渲染。光的头部面向相机。耳机每次转向发出 2 到 5 个音符。
- 皮肤动画只读取玩家状态，不影响移动、输入、转向、碰撞体、拾取半径、引导框判定、复活或结算。
- `assets/skins.js`、`assets/motion.js`、`assets/skinfx.js` 提供模型、动作和粒子配置；`lib/skins.js`、`lib/rig.js`、`lib/skin-effects.js` 和 `lib/wardrobe.js` 负责实机与列表显示。制作关卡请完整保留这些文件。
- 不包含商店支付、账号解锁或在线同步功能。

## 皇冠图标摆放与触发器规则

皇冠（`crown`）与其他收集物不同，包含**实体皇冠模型、拾取后出现的地面贴花图标、复活点信息**以及**斜 45° 触发盒**，迁移时需特别留意：

### 1. 皇冠图标（贴花）摆放
- 皇冠实体 `Crown` 放在 `o.pos`（或由 `o.t` / `lane` / `lift` 采样得到的路线点 `[x, y, z]`）。
- 拾取皇冠后显示的地面轮廓图标（`CrownOutline` 黑色 `2.55×2.36` + `CrownInside` 金色 `#ffce00` `2.49×2.30`）作为皇冠节点的子节点，固定偏移在渲染坐标 **`(3, 0, 3)`** 处（即相对皇冠中心向斜侧偏移，并随皇冠自身的 `rotationY` 一起旋转），平面朝向固定为四元数 `(-.27059805, -.65328148, .65328148, -.27059805)`，以贴合标准斜 45° 视角。
- 拾取后约 `0.625` 秒延迟开始填充金色内部贴花（耗时 `0.3125` 秒渐显）；复活时自动播放 `CrownUp` 反向淡出。
- **摆放建议**：
  - 将皇冠本身放在道路中心（用 `t` 或 `pos` 精准对齐路线高度 `y`），确保玩家视觉上穿过皇冠。
  - 若 `rotationY` 为 `0` 时地面贴花图标被墙体、装饰或悬崖遮挡，可微调 `rotationY` 或检查皇冠周围留空；**不要**为了迁就贴花图标而把皇冠本体挪离道路中心。
  - 复活位置与方向优先通过 `revive` 和 `reviveHeading` 单独指定，确保复活点落在安全地面中心且朝向正确。

### 2. 皇冠触发器（45° 无限拉长逻辑）
- 皇冠（以及 `heart`、`ttfCheckpoint`）的检测使用**斜向 45° 旋转的定向包围盒**（见 `lib/simulation.js`）：
  - 实际检测角度为 **`(o.rotationY || 0) - 45°`**（**沿 45° 方向斜切道路**，而不是垂直于路线朝向）。
  - 模板默认尺寸为 `o.size || [1, 5, 10]`（厚度 `1`、高度 `5`、沿 45° 斜向拉长长度 `10`）。
- **设计原则**：皇冠触发器在原版玩法中属于 **45° 斜向无限拉长** 的检查线——无论玩家在该节点附近提前/延后转弯偏移了多少，只要越过该 45° 检查线都应稳定触发检查点。
- **迁移注意**：
  - 模板默认长度 `10` 对常规宽度直道够用，但遇到**超宽平台、多岔路、大偏移跳跃或允许早/晚按产生较大横向偏移**的路段时，请显式放大 `size` 的第三分量（例如 `size: [1, 5, 60]` 或 `[1, 5, 200]`），确保沿 45° 斜向足够覆盖整个可通行区域（等同无限拉长效果）。
  - 同时注意：若地图存在与该 45° 延长线相交的**另一条折返/平行路段**，不要盲目拉到穿入其他路段，应控制 `size[2]` 或配合 `pos` / `rotationY` 避免提前误触。

示例配置：

```js
{
  type: "crown",
  t: 12.5,
  rotationY: 0,
  size: [1, 5, 80],          // 沿 45° 斜向充分拉长，防止偏移漏触
  revive: [120, 0, 50],      // 复活坐标（道路安全中心）
  reviveHeading: 90,         // 复活后的移动方向
  restore: { bridge: { active: true } }, // 可选：复活时恢复机关状态
  onRevive: []               // 可选：复活时触发的动作列表
}
```

## 测试场

测试按钮位于画面右侧。正式关卡省略 `testScene` 即可隐藏测试面板。

| 按钮 | 测试内容 |
| --- | --- |
| 全程 | 自动转向，速度从 10 变为 16 再变为 14 m/s，收集 3 颗钻石和 1 顶皇冠，进入金字塔结算。 |
| 引导线 | 手动完成 4 次转向。点击画面或按空格转向，检查长短虚线按各自中心的时间独立消失、引导框触发黄色贴图。 |
| 跳跃 | 自动测试起跳、空中留白和落地。 |
| 碰撞 | 自动撞墙。用普通、耳机检查碎块翻滚，再切换其他皮肤检查专属动作或消失效果。 |
| 跌落 | 移除桥面，检查跌落出界。 |
| 落水 | 移除桥面并启用水域，检查落水判定和音效。 |
| 重置 | 返回待机状态。 |

按 R 重置。出现复活提示时，按 E 复活或 Q 放弃。复活后按空格继续。

### 转向回归检查

在引导线模式下分别于约 0.92 秒和 1.08 秒进行第一次转向。按当前关卡初速度，转向位置应分别接近 X = 9.2 和 X = 10.8，不能都跳到引导框的 X = 10。该检查针对手动输入，全程按钮使用自动演示。

## 文件

- `index.html` 为唯一场景入口，`level.js` 保存关卡配置。
- `main.js` 和 `controls.js` 负责启动、测试切换和状态显示。
- `lib/` 包含模拟、渲染、拾取、碰撞碎块、皮肤逻辑及第三方库和许可。网页刚体使用 Cannon.js，运动细节与 Unity PhysX 可能有差异。
- `assets/` 包含模型、贴图、界面、音乐和音效。

## 引导与结尾规则

1. 引导框为空心虚线方框，中心不加星星。引导线是长短交替的虚线。二者共用 `guide.color` 和相同的不透明度。框触发后才显示原版黄色贴图，约 0.56 秒扩散淡出。
2. **每一小段虚线都是独立的显示单元。** 按短段 0.5、间隔 0.2、长段 2、间隔 0.2 的顺序循环。每一段以自身中心在路线上的到达时间为基准，默认提前 0.1 秒整个隐藏。起点和终点之间有变速时，自动路线按各段实际速度计算。手工布点按相邻点时间插值。禁止逐帧缩短线段、一次清掉两个框之间的全部线段，或根据框是否点亮来决定线段去留。
3. **每个框单独检测时间和距离。** 默认点击时间与目标时间的差值小于 0.25 秒，并且玩家中心与框中心的三维距离不超过 1 个世界单位，才会点亮。触发时换成黄色贴图，放大淡出。未命中的框不妨碍后续点击。开始时预显前 5 秒的提示，后续提前 2.5 秒显示。点击只改变朝向，绝不校正坐标。
4. **悬空处不画引导线。** 路面中断、桥面关闭、跳跃起飞至落地之间都留空。跳跃区间按预设路线模拟。动态分支、移动平台或特殊跳跃与预演不同的地方，可手工断线。带跳跃的测试用右侧“跳跃”按钮，3.8 秒起跳。另用“跌落”和“落水”检查断桥。
5. 金字塔从开门开始锁定转向，禁止玩家点击、自动谱面和普通转向机关再改变方向。允许结尾脚本指定一次最终朝向。模板的 `finish` 时间是金字塔收尾的起点。本场 7.5 秒进入收尾，12.5 秒完成。
6. 页面标题跟随 `level.js` 的 `title`。页面图标默认从当前关卡画面中心截取。也可以将本关截图放在 `assets/`，用 `cover: "assets/关卡截图.png"` 指定。不得拿其他关卡的图代替。入口文件保留 `index.html` 方便部署。

### 引导线与引导框的使用

引导线系统支持三种开启方式：
- `guide: false`（默认）：完全关闭。
- `guide: true`：自动读取起点与 `turns` 生成引导框和虚线（起点框默认 `canBeTriggered: false`，框中心高度为 `y - 0.45`）。
- `guide: { ... }`：使用自定义参数或手工布点数组 `points`。

运行途中也可以通过事件动态开关引导线显示（兼容 Unity 名称 `GuidanceEnabled`）：

```js
events: [
  { type: "guide", t: 10, value: false }, // 10 秒起隐藏引导线
  { type: "guide", t: 18, value: true }   // 18 秒起恢复显示
]
```

#### 全局配置参数

| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `color` | `"#86492f"` | 引导框与引导虚线共用的颜色。 |
| `createLines` | `true` | 设为 `false` 时只显示引导框，不生成连接虚线。 |
| `lineGap` | `0.2` | 虚线起止端与引导框边缘（半宽 `0.75`）之间的留白，总边距为 `0.75 + lineGap`。 |
| `lengthPattern` | `[0.5, 0.2, 2, 0.2]` | 虚线分段循环数组，必须为**成对正数**且每项 `≥ 0.01`，依次表示「实段, 间隔, ...」。 |
| `initialTime` | `5` | 开局时立即预显示的时间范围（`t ≤ initialTime`）。 |
| `advanceTime` | `2.5` | 后续引导框提前出现的时间（`t ≥ point.t - advanceTime`）。 |
| `linePartTimeOffset` | `-0.1` | 每小段虚线相对于自身中点到达时间的隐藏偏移（默认提前 `0.1` 秒整段隐藏）。 |
| `triggerDistance` | `1` | 玩家中心与框中心的三维触发距离上限（可在单个点上覆盖）。 |
| `triggerTimeOffset` | `0.25` | 点击时刻与框目标时间 `t` 的允许误差上限（可在单个点上覆盖）。 |
| `points` | 自动采样 | 手工引导框数组，省略时自动从 `[0, ...turns]` 生成。 |

#### 手工布点（`points`）写法

坐标 `pos` 是引导框**中心**（不是玩家中心），框尺寸固定为 `1.5×1.5`；玩家中心在 `Y = 0`、路面顶面在 `-0.5` 时，通常将框抬高 `0.05` 放在 `Y = -0.45`：

```js
guide: {
  color: "#86492f",
  createLines: true,
  lineGap: 0.2,
  lengthPattern: [0.5, 0.2, 2, 0.2],
  initialTime: 5,
  advanceTime: 2.5,
  linePartTimeOffset: -0.1,
  triggerDistance: 1,
  triggerTimeOffset: 0.25,
  points: [
    { t: 0, pos: [0, -0.45, 0], canBeTriggered: false },
    { t: 1, pos: [10, -0.45, 0], haveLine: false },
    { t: 2, pos: [10, -0.45, 10], triggerDistance: 1.2, triggerTimeOffset: 0.3 }
  ]
}
```

- `haveLine: false`：只取消从**当前框到下一框**的虚线，不影响前后其他路段。
- `canBeTriggered: false`：该框仅作静态提示，点击时不触发黄色扩散贴图（如起点框或纯路线提示点）。
- `t`（可选）：未填时按路线顺序投影估算；遇**自交、折返或重复经过同一位置**时请务必显式填写递增的 `t`。
- `triggerDistance` / `triggerTimeOffset`（可选）：单独覆盖当前框的判定距离与时间窗。
- 引导框触发后仅切换黄色贴图（约 `0.56` 秒放大淡出），**不会**影响虚线各小段的独立隐藏时间，也**绝不**吸附或修正玩家位置。
- 金字塔开门后（`t ≥ endAt`），模板会自动过滤并停止显示后续引导点。

## 如何更新模板

当你已经用旧版模板制作了关卡，想升级到新版模板时，按以下步骤操作，避免覆盖自己的关卡数据或破坏皮肤系统：

1. **先备份现有工程**：复制一份当前关卡文件夹，重点保留：
   - `level.js`（以及你拆分的关卡数据/自定义钩子脚本，如有）
   - `assets/` 中本关**新增**的音乐、图片、封面截图等专属文件
   - 如在 `index.html` 中改过图标或统计代码，先记录差异
2. **用新版模板替换公共引擎文件**（直接整目录覆盖下列文件/目录）：
   - `lib/`（含 `three.min.js`、`cannon.min.js`、`core.js`、`simulation.js`、`render.js`、`player.js`、`pickups.js`、`impact.js`、`skins.js`、`rig.js`、`skin-effects.js`、`wardrobe.js`、`wardrobe.css` 及许可文件）
   - `controls.js`、`main.js`、`index.html`
   - 公共 `assets/` 资源：`assets/prefabs.js`、`assets/ui.js`、`assets/skins.js`、`assets/motion.js`、`assets/skinfx.js` 及公共音效（`Drowned.wav`、`Hit.wav`、`Pickup.wav`、`Tap.wav`、`Witch1–5.wav`）
   - `README.md`
   - **切勿覆盖**你自己的 `level.js` 和本关新增的专属资源。
3. **核对配置兼容性**：
   - **皮肤/头饰编号**：核对 `level.js` 中 `world.skin`、`world.hat` 的编号是否与新版 README 表格一致。
   - **移除测试面板**：正式关卡请确认 `level.js` 中没有 `testScene: true`。
   - **皇冠触发器**：检查本关所有 `crown` 是否需要显式补充 `size`（45° 拉长长度）和 `revive` / `reviveHeading`。
   - **浏览器缓存**：升级后建议强刷（`Ctrl + F5`）；若本地开发更换了皮肤编号，检查皮肤存档是否自动切回新版 `dlmtp.skin.v2`。
4. **验证清单**：
   - 用本地静态服务器（`py -m http.server 8080 --bind 127.0.0.1`）打开新页面，确认控制台无红字报错。
   - 检查自动演示（按 `A`）全程走线、变速、跳跃、收集、皇冠、金字塔是否正常。
   - 检查手动点击与提前/延后转向（不吸附、不纠偏）。
   - 检查换装面板能否正常打开、切换代表性皮肤（如 `0` 普通、`1` 耳机、`3` 宙斯、`10` 毛笔、`15` 蛇）及头饰并正常显示特效。
   - 检查 `assets/` 相对路径与大小写（线上 Linux 服务器区分大小写）。

## 将 Unity 制作的跳舞的线作品迁移到 HTML（详细指南）

网页直接运行 JavaScript，不能把 `.unity`、`.prefab`、C#、Animator 或 Timeline 直接改后缀当成 HTML。请使用自己有权分发的工程和素材，保留原 Unity 项目，在单独复制的模板文件夹中迁移。

> **再次提醒**：迁移过程中（无论人工还是 AI），**严禁修改任何皮肤相关文件**（`assets/skins.js`、`assets/motion.js`、`assets/skinfx.js`、`lib/skins.js`、`lib/rig.js`、`lib/skin-effects.js`、`lib/wardrobe.js`、`lib/wardrobe.css`）及皮肤/头饰编号。只编辑副本的 `level.js` 并按需添加本关资源。

### 第一步　从 Unity 提取完整关卡参数

在 Unity 场景中逐项记录以下信息（注意：**父物体有旋转或缩放时，必须记录世界坐标 `transform.position` 和世界尺寸 `lossyScale`，不要直接抄子对象的 `localPosition` / `localScale`**）：

1. **基础参数**：
   - `Player` 起点 `[X, Y, Z]`（`start`），初始两个朝向的 Y 轴欧拉角（`directions`，如 `[90, 0]`；Unity 中 `90°` 沿 `+X`，`0°` 沿 `+Z`）。
   - 初始速度（`speed`）与重力向量（`gravity`，如 `[0, -9.3, 0]`）。
   - 音乐文件、总时长（`duration`，以秒为单位）以及音频延迟（`delay`：正数延后音乐，负数延后玩家起跑）。
   - 主路线宽度（`width`）和路面厚度（`height`，默认 `1`；玩家中心在 `Y = 0` 时，路面顶面位于 `Y = -0.5`）。
   - 碰撞盒大小（`head`，默认 `[0.3, 1, 0.3]`）。
2. **精确转弯时间（`turns`）**：
   - 统一以**玩家开始运动**的时刻为 `t = 0`。
   - 若只有录像帧号，按 `(当前帧 - 起始帧) / 录制帧率` 换算。
   - 若速度恒定，可用 `累计路程 / 速度` 计算；有变速段必须拆段累加，不能用平均速度硬算。
   - 不要把 `0` 填入 `turns`；所有时间必须严格递增且小于关卡结束/金字塔开门时间。
3. **地形与空缺**：
   - 断崖、无路区间记录到 `gaps: [[开始秒, 结束秒], ...]`。
   - 独立桥面、活动平台、斜坡近似段记录到 `nodes`（`collider: "ground"`）。
   - 墙体/障碍物记录到 `nodes`（`collider: "obstacle"`）或 `objects`（`type: "obstacle"`）。
   - 死亡区（水域、边界、碰撞）记录到 `waterY`、`bounds` 或 `objects` 中的 `KillPlayer`（`reason: "Drowned" | "Hit" | "Border"`）。
4. **收集物与检查点**：
   - 记录每颗钻石（`gem` / `ttfGem` / `checkpointGem`）、水晶（`crystal`）、皇冠（`crown`）、爱心检查点（`heart` / `ttfCheckpoint`）的时间或世界坐标。
   - **皇冠重点检查**：记录 `pos` / `t`、`rotationY`、`revive`、`reviveHeading`，并按前文「皇冠图标摆放与触发器规则」确认贴花朝向和 45° 拉长 `size`。
5. **相机、光照、雾与后处理**：
   - `CameraFollower` 初始 `pitch`、`yaw`、`roll`、`distance`、`fov`、`offset`、`near`、`far`。
   - 平行光角度（`angle`）、颜色（`light`）、强度（`intensity`）、阴影强度（`shadowStrength`）。
   - 环境光模式（`ambientMode`: `Color` / `Trilight` / `Skybox`）及对应色值。
   - 雾效模式（`fogMode`: `Linear` / `Exponential` / `ExponentialSquared`）、雾色（`fog`）、起止距离（`near` / `far`）或密度（`density`）。
   - 如有 Timeline/Animator 控制相机、灯光、雾或节点显隐/变色，整理为时间关键帧数组 `tracks`。
6. **引导线与结尾**：
   - 引导线颜色（`guide.color`）、虚线分段（`lengthPattern`）、是否有不画线的拐点（`haveLine: false`）、手工布点坐标（`pos` 为框中心，地面在 `y - 0.45`）。
   - 金字塔开关（`pyramid: true`）与开门触发时间（`events` 中的 `{type: "finish", t: ...}`），并确认终点直行缓冲空间充足（模板自动留出 `70` 世界单位）。

### 第二步　先跑通最小骨架（白盒验证路线）

先把布景和复杂动画放一边，只用**起点 + 转弯 + 变速 + 跳跃 + 收集物 + 皇冠 + 金字塔**跑通完整路线。以下是可直接替换测试副本 `level.js` 的完整示例：

```js
const world = {
  title: "晨光练习",
  music: "assets/SampleTrack.mp3",
  // skin: 1, hat: 1, // 可选：指定默认皮肤与头饰（编号见上表），不填则读取用户本地选择
  start: [0, 0, 0],
  directions: [90, 0],
  speed: 10,
  gravity: [0, -9.3, 0],
  duration: 7,
  ground: "road",
  width: 4,
  turns: [1, 2],
  gaps: [],
  guide: { color: "#86492f" },
  pyramid: true,
  objects: [
    { type: "gem", t: 0.5 },
    { type: "crown", t: 1.5, rotationY: 0, size: [1, 5, 60], revive: [10, 0, 5], reviveHeading: 0 },
    { type: "gem", t: 5.1 }
  ],
  events: [
    { type: "jump", t: 2.8, power: 500 },
    { type: "finish", t: 6 }
  ],
  camera: { pitch: 54, yaw: 45, distance: 25, fov: 80 },
  env: { background: "#c6d8e8", fog: "#c6d8e8", near: 16, far: 75 },
  nodes: [],
  tracks: []
};
```

打开 `index.html`，按 `A` 自动演示：预期 `1s` 到 `[10, 0, 0]`，`2s` 到 `[10, 0, 10]`，`6s` 进入金字塔收尾。按 `R` 重置后手动点击测试手感。**必须先保证音乐对拍、拐点坐标、跳跃落点、皇冠复活和收集物全部准确，再开始搭布景和特效。**

### 第三步　Unity 组件与 HTML 字段对照表

| Unity 数据 / 组件 | HTML 配置写法 | 注意事项 |
| --- | --- | --- |
| `Transform` | `[X, Y, Z]`，`directions: [90, 0]` | **不要手动取反 Z 轴**，渲染器会自动转换坐标系。 |
| 道路与断崖 | `ground: "road"`，`width`、`height`、`gaps: [[a,b]]` | 若用整块平面铺地，改为 `ground: "platform"` + `platform: [W, L]`。 |
| 自建地面/桥面 | `nodes` 中设 `collider: "ground"` | 玩家中心 `Y = 0` 时，地面上表面应位于 `-0.5`（即厚 `1` 时中心 `Y = -1`）。 |
| `BoxCollider` 障碍 | `nodes` 中 `collider: "obstacle"` 或 `objects` 中 `type: "obstacle"` | 复杂网格用多个盒子分段近似；旋转用 `rotation: [rx, ry, rz]`。 |
| `Gem` / `Crystal` | `objects`: `{type:"gem", t: ...}` 或 `pos: [x,y,z]` | 支持 `lane`（横向偏移）与 `lift`（抬高），`fake: true` 不计分。 |
| `Crown` / `Checkpoint` | `objects`: `{type:"crown", t/pos, size:[1,5,N], revive, reviveHeading}` | 默认触发盒为 `(rotationY\|\|0)-45°`；宽路/偏移路务必拉长 `size[2]`。 |
| `Speed` | `events`: `{type:"speed", t: 2, value: 14}` | `value` 必须为正数；对 `actor` 变速时传 `target`。 |
| `Jump` | `events`: `{type:"jump", t: 3, power: 500}` | `power` 按原版除以 100 施加初速度 `v[1]`；转向可加 `turn: true`。 |
| `GravityTrigger` | `events`: `{type:"gravity", t: 4, value: [0, -9.3, 0]}` | 必须为三维数组。 |
| `ChangeDirection` | `events`/`objects`: `{type:"direction", value:[90, 0]}` 或 `type:"turn"` | 同一时间不要同时写 `turns` 和强制转向机关。 |
| `Teleport` | `events`/`objects`: `{type:"teleport", t, to:[x,y,z], heading}` | 会清空速度并截断尾巴。 |
| `KillPlayer` | `objects`: `{type:"kill", reason:"Drowned"\|"Hit"\|"Border", pos, size}` | 也可用全局 `waterY`（水面高度）和 `bounds: {min, max}`。 |
| `EventTrigger` | `objects`（空间）或 `events`（时间），配 `actions: [...]` | 可设 `invokeOnClick: true`、`invokeOnAwake: true`、`onFinished: [...]`。 |
| `SetActive` | `{type:"active", target:"节点id", value: false}` | 需先在 `nodes` 中定义同 `id` 节点。 |
| `SetMaterialColor` | `{type:"material", target:"节点id", value:"#rrggbb", duration:1}` | 支持渐变 `ease`: `linear` / `sine` / `in` / `out` / `step`。 |
| `CameraTrigger` | `{type:"camera", value:{pitch,yaw,roll,distance,fov,offset,follow}, duration:2}` | `follow: false` 会锁定触发时锚点。 |
| `CameraShakeTrigger` | `{type:"shake", power: 0.4, duration: 0.35}` | 结束后自动归零。 |
| `SetLight` / `SetAmbient` | `{type:"light", value:{light,intensity,angle}, duration}` / `ambient` | `ambient` 渐变模式传 `{mode:"Trilight", sky, equator, ground}`。 |
| `SetFog` | `{type:"fog", value:{mode,near,far,density,color,enabled}, duration}` | `mode` 支持 `Linear` / `Exponential` / `ExponentialSquared`；`syncBackground: false` 可独立调雾色。 |
| `SetSkybox` | `env.skybox` 或 `{type:"skybox", value: ...}` | 支持全景图路径、6 张图数组（`+X,-X,+Y,-Y,+Z,-Z`）或渐变对象 `{top,horizon,bottom}`。 |
| `CameraColorFromSprite` | `env.spriteBackground` 或 `{type:"spriteBackground", src:"..."}` | 自动从图片主色取背景色；同源/本地服务下才可读取像素。 |
| `Timeline` / 关键帧 | `tracks: [{target:"camera"\|"env"\|"post"\|节点id, keys:[[t,{...},"sine"]]}]` | `keys` 时间必须严格递增。 |
| `Henshin`（变身） | `{type:"henshin", target:"节点id", body:false, tail:true, offset:[0,0,0]}` | 只是视觉形态切换，不影响碰撞逻辑。 |
| `Pyramid` | `pyramid: true` + `events: [{type:"finish", t: ...}]` | 终点后至少预留 `70` 世界单位直行空间，不要安排转弯。 |

### 第四步　迁移音画资源与运行调试

1. **音频**：导出为浏览器兼容性好的 `MP3` 或 `WAV`，放进 `assets/`，在 `level.js` 中使用相对路径。若越往后越跑偏，先检查 `speed` 与 `turns` 的时间换算，**不要**只靠调整 `delay` 硬凑。
2. **图片与贴图**：导出为 `PNG` 或 `JPEG`，图片节点用 `{id:"art", shape:"image", src:"assets/art.png", pos:[8,3,5], size:[4,3,1]}`。自定义 FBX、Shader、复杂粒子系统需要单独转换为网页资源，不能把 Unity 文件路径直接填进 `shape`。
3. **封面图标**：可将本关截图放到 `assets/` 并设置 `cover: "assets/cover.png"`；省略时自动截取开局画面中心。
4. **本地调试服务器**：部分浏览器会拦截 `file://` 协议下的图片取色或资源加载，建议在工程目录运行：
   ```bash
   py -m http.server 8080 --bind 127.0.0.1
   ```
   然后用浏览器访问 `http://127.0.0.1:8080/`。
5. **发布检查**：移除 `testScene: true`，保留 `index.html`、`level.js`、`main.js`、`controls.js`、`lib/`、`assets/` 和 `README.md`，严格核对文件名大小写与相对路径。

### 第五步　常见坑排查清单

- **开局越跑越偏**：检查是否有漏掉的变速事件、`turns` 时间是否把 `delay` 算重复、以及是否把 `localPosition` 当成了世界坐标。
- **皇冠漏触或复活后立即死亡**：检查皇冠 `size[2]`（45° 拉长长度）是否太短、`rotationY` 是否错误、以及 `revive` 的 `Y` 值和路面顶面是否匹配。
- **跳跃后引导线没断开**：检查跳跃时间与重力参数是否匹配，`gaps` 或 `bridge` 节点是否正确设置了 `collider: "ground"`。
- **刚体/碰撞与 Unity 略有差异**：网页版物理使用 Cannon.js，斜面、边界擦边或高速弹跳建议实测微调节点尺寸（不要改引擎代码）。
- **页面报错 `Cannot read image pixels` / 跨域错误**：不要直接双击打开 `index.html`，改用本地 HTTP 服务器打开。
- **换了皮肤或改了颜色后外观不对**：不要修改 `lib/skins.js` 等皮肤文件，检查 `world.env.line`、雾效和灯光参数。

### 第六步　最终验收

- 对照 Unity 录像核对开头、中段、每次变速、每次跳跃和最后一个拐点的时间与位置。
- 分别跑通：**自动演示**、**手动游玩**、**故意早按/晚按/漏点**各一次，确认不吸附、不纠偏。
- 检查碰撞碎块、跌落出界、落水、钻石碎片落点、皇冠贴花位置、皇冠 45° 触发与复活、金字塔锁方向及结算数量。
- 检查皮肤与头饰切换正常，确认未改动任何皮肤文件。
- 检查页面标题、封面图标、`README.md` 和所有相对路径。

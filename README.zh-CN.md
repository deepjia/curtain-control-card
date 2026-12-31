# 窗帘控制卡

[English](README.md) · [下载发布版](https://github.com/deepjia/curtain-control-card/releases/latest)

![布帘、纱帘与日夜蜂巢帘的操作示意](preview.svg)

## 安装

在 HACS 的「自定义仓库」添加 `https://github.com/deepjia/curtain-control-card`，类别选择「仪表盘」（部分版本叫 Lovelace 或 Plugin）。下载并刷新浏览器。无需加入默认商店。

也可手动将 [JS 文件](dist/curtain-control-card.js) 放进 `/config/www/`，在仪表盘资源中添加 JavaScript 模块 `/local/curtain-control-card.js`。两种方式选一种，避免重复注册。

## 双开帘

添加手动卡片，将示例实体替换为你自己的。双侧同步使用同一个支持百分比定位的 cover。分别控制两台电机时，请先在 HA 里合成一个可定位的实体。

```yaml
type: custom:curtain-control-card
entity: cover.example
layout: pair
mushroom:
  icon: mdi:curtains
  show_position_control: true
```

布帘用 `pair`，纱帘用 `sheer`。向外拖动打开，向内拖动合拢。安装 Mushroom 后可保留它的首页外观和行内滑杆。点击或长按打开弹窗，右下角可回到原生详情。省略 mushroom 时使用内置入口，设置 `inline: true` 则直接展示完整控件。

## 日夜蜂巢帘

```yaml
type: custom:curtain-control-card
entity: cover.example_shade
layout: dual
mushroom: true
mode_entity: select.example_modes
presets: [夜帘, 混合, 日帘, 半开, 全开]
note: 遮光度按设定值显示
```

左侧「开启」控制底杆，右侧「遮光」控制中杆，向上拖动分别增大开度和夜帘比例。两杆重合时仍可分别操作。全开后先下放底杆再调遮光。

需要一个同时支持 position 和 tilt 的窗帘实体。position 表示露出的玻璃比例，tilt 表示剩余帘布中的夜帘比例。如果 tilt 越高越透光，请设置 `invert_tilt: true`。两个物理电机需要在 HA 后端完成位置换算，卡片不会直接控制两台电机。若后端使用记忆值，遥控器调整后可能不同步。

配合 [Day Night Shade 1.1+](https://github.com/deepjia/ha-day-night-shade) 使用时可省略 `presets`。卡片自动显示五个模式，在「混合」和「半开」下方分别标明遮光与开启的目标比例，随集成设置自动更新。

没有模式选择器时删去 mode_entity 和 presets 两行。预设名称必须与 select 的选项完全相同。可通过 drape_color 和 sheer_color 设置两种布局共用的深浅色，颜色值请加引号。

拖动中只预览，松手后才发送目标值。方向键每次调 5%，Home 和 End 直达两端。设备不可用时暂停拖动。完整参数、模拟器和测试方法见 [英文说明](README.md)。

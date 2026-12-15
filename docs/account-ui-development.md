# 头像菜单与账号页面：开发参考

预览地址：`http://127.0.0.1:18765/ui-kit.html`。设计与验收以 [简明规范](account-ui.md) 为准；本文件补充组件接口及代码位置。

## 维护边界与文件职责

| 文件 | 职责 |
| --- | --- |
| `account-components.css` | 公共设计变量、基础组件、模型 / 筛选菜单、表格、状态、文字规范、个人资料、紧凑弹窗及旧模板适配 |
| `account-components.js` | `AccountUI`：线框图标、弹窗、下拉选择、密码可见性、个人资料模板、原生选择器适配；不读取或持久化账号状态 |
| `account-menu.css` | 头像菜单及发票说明组合组件；菜单专用底色与布局 |
| `account-ui.css` | 页面布局、看板和 API 成本业务组合的布局、明细抽屉响应式布局，以及旧页面适配 |
| `account-settings.js` / `account-security.js` | 资料、创作偏好及安全业务状态与校验 |
| `account-wallet.js` / `account-center.js` | 账户记录、团队和消耗明细业务逻辑；通过公共组件显示弹窗和选择菜单 |
| `account-menu.js` | 菜单入口、充值和发票说明交互 |
| `home-header.css` | 新首页、项目首页及 `.account-area-active` 账号页面共享右上角操作组；账号页隐藏旧活动/充值文字按钮，保留原入口事件及左侧返回，手机隐藏品牌文字避免重叠 |
| `ui-kit.html` / `ui-kit.js` | 可交互的组件目录与隔离示例数据 |
| `ui-kit.css` | 组件目录布局，不覆盖产品控件外观 |

产品及组件目录均先加载既有页面样式，再加载 `account-ui.css`、`account-components.css`、`account-menu.css`。页面布局可按场景不同，控件外观由公共文件决定。历史 `account-settings.css`、`account-polish.css` 和 `account-wallet.css` 仍作为兼容层存在；不要在那里新增覆盖公共组件的外观规则。

预览菜单从产品 `index.html` 读取当前菜单 DOM，避免维护两份入口。个人资料使用同一个 `AccountUI.profile()` 模板。图标、弹窗和选择菜单直接调用产品同一 API；预览仅修改隔离的演示状态，不保存实际账号资料。

## 组件目录

| 组件 | 公共接口 / 类 | 已使用位置 |
| --- | --- | --- |
| 主按钮 / 次按钮 / 文字操作 | `au-button` / `au-button is-secondary` / `au-link`、`ac-text-button` | 菜单页面、弹窗、资料修改、记录详情 |
| 字段 / 提示 / 警示 / 错误 / 高亮 | `au-label` / `au-hint` / `au-warning` / `au-error` / `au-highlight` | 资料、安全、成员和调拨表单；旧 `as-*` 与 `ac-*` 类由公共规则适配 |
| 输入框 / 搜索框 | `au-field` / `ac-search`；钱包 `wl-search` 为相同视觉的兼容类 | 昵称、密码、成员搜索、记录搜索、日期范围 |
| 密码输入 | `au-password` + `au-password-toggle`；旧 `as-input-shell` + `as-password-eye` | 密码修改与身份验证 |
| 模型 / 筛选菜单 | `AccountUI.select()`，`as-model-trigger`、`as-model-picker`、`as-model-option` | 创作偏好、账户记录、消耗明细、团队成员、API 筛选 |
| 表单选择 | `AccountUI.enhanceSelects(root)` | 成员项目、调拨类型、团队项目与状态；保留原 select 的值和 change 事件 |
| 搜索多选 | `AccountUI.multiSelect(root, {options, values})`，返回 `getValue()` | 成员所属项目；搜索、连续勾选、移除及空结果 |
| 分段 / 页面 Tab / 日期快捷项 | `ac-segments` / `as-tabs`、`wl-tabs`、`td-tabs` / `ac-periods` | 费用来源、记录类型、看板和时间范围；页面 Tab 使用下划线 |
| 滚动条 | `au-scrollbar`；弹窗、表格和下拉菜单已接入 | 长内容及横向溢出内容；设置具体方向和容器尺寸 |
| 状态 | `ac-status`，停用或退回增加 `is-muted` | 成员、任务和记录 |
| 表格 / 详情 / 空态 | `ac-table` / `ac-detail-list` / `ac-empty` | 成员、消耗和记录详情；钱包表格为其业务适配；明细密集表采用 `ac-consumption-table` |
| 会员当前/待恢复详情 | `AccountUI.membershipValue(profile, className)` / `syncMembershipCard(card, profile)` / `membershipState(profile)` | 账户管理、头像菜单、新首页克隆菜单、组件库；`profile.membershipSchedule`可传current{name,days}、queued[{name,days}]、autoRenew；缺省为29/24天前端示例，无存储/扣款/计时任务。共享悬浮层使用manual popover顶层避免裁切；桌面头像说明优先置于菜单左侧，点击说明不关闭菜单，触控点击展开而不在合成焦点阶段提前展开。充值中心内原型状态通过MembershipPreview.getProfile()提供隔离profile，仅#/membership有效；membership-preview-change关闭旧说明并重置共享取消演示缓存、同步新首页头像。详情包含操作时使用非模态dialog角色；取消入口调用共享紧凑确认弹窗，确认仅更新本页按会员名称隔离的取消状态、现有触发器数据并发出membership-renewal-cancelled，新首页更新当前预设的续费布尔值和套餐说明，不改变天数。暂无账号存储/真实取消服务；刷新恢复默认，重新选择预设重置取消状态 |
| 普通卡片 / 指标卡 / 作品卡片 | `au-card` / `td-stats` / `creator-video-card` | 团队、看板、创作主页 |
| 开关 | `au-switch` + `role="switch"` + `aria-checked` | AI 水印 |
| 操作弹窗 | `AccountUI.dialog()` + `au-compact-dialog` | 发票、说明、资料和安全操作；复杂安全流程保留表单结构，复用同一外壳样式 |
| 长规则 / 明细抽屉 | `ac-watermark-dialog` / `ac-consumption-drawer` | AI 水印、我的消耗、团队消耗和调拨 |
| 未接入 API | `ac-api-unavailable` | 我的消耗明细；开通状态由本地预览开关控制 |
| 头像菜单 / 资料 | `avatar-panel` / `AccountUI.profile(profile)` | 产品和组件目录使用同一菜单 DOM 与资料模板 |
| 账号与安全 | `AccountUI.securitySummary(profile, options)` | 主账号联系方式/密码状态与子账号账号/团队；产品和目录同源 |

账号修改复用原有格式校验、验证身份、更换说明勾选和一年冷却规则，主账号统一由安全预览控制器 `open('account')` 处理；子账号继续使用原弹窗。`loginAccount` 与 `accountNextChange` 在产品隔离会话中保存，刷新保留；初始化兼容原资料中已修改的 `account/accountNextChange`。联系方式绑定/换绑只写入对应 phone/email 和预览场景，不写 loginAccount，无论原账号是否自定义均保持不变；六种预览切换保留已自定义账号及冷却；组件目录共用流程但不保存产品状态。未接入真实登录账号修改，也不联动独立 `DemoAuth` 登录演示。

账号安全控制器 `createAccountSecurityPreview({initial, storageKey, onChange, onNotify})` 位于 `account-security.js`，暴露 `card()`、`connect(root)`、`open(kind)`、`getState()`、`close()`。产品通过 `getAccountSecurityPreview()` 使用 `sessionStorage` 的 `phanty-main-security-preview-v1` 隔离模拟状态；组件目录不传存储键，状态仅在目录页面内存中，不覆盖产品资料。预览状态下拉复用 `AccountUI.select`，安全弹窗复用 `AccountUI.dialog`、`au-field`、`au-code-field`、`au-password`、主次按钮。验证码状态关联目标、5分钟有效、60秒重发；切换验证方式或改变目标清除验证码。演示密码仅保存随机盐 PBKDF2 哈希，不保存明文；模拟设置/修改只影响账号安全预览状态，不写入正式凭证或登录服务。新旧首页头像菜单读取同一预览状态以同步联系信息与密码提示；页面不显示假验证码及密码。


## 设计变量

| 用途 | 变量 | 当前值 |
| --- | --- | --- |
| 页面 / 卡片 / 输入框 | `--au-page` / `--au-surface` / `--au-field` | `#050505` / `#1B1B1B` / `#262626` |
| 弹窗 / 下拉菜单 / 选项 | `--au-dialog` / `--au-menu` / `--au-option` | `#222222` / `#202122` / `#2E3031` |
| 正文 / 辅助 / 弱化 | `--au-text` / `--au-secondary` / `--au-muted` | `#EDEDED` / `#A0A0A0` / `#858585` |
| 主操作 / 文字 | `--au-accent` / `--au-ink` | `#F2F2F2` / `#171717` |
| 链接 / 悬停 | `--au-link` / `--au-link-hover` | `#85D4CF` / `#B0E9E4` |
| 错误 / 警示 / 普通高亮 | `--au-error` / `--au-warning` / `--au-highlight` | `#DC9A94` / `#C6AC7A` / `#EDEDED` |
| 菜单权益底色与文字 | `--au-benefit-surface` / `--au-benefit-text` / `--au-benefit-muted` | 低饱和灰绿色渐变 / `#D7E4DF` / `#99AAA4` |

字体使用系统无衬线（PingFang SC / Microsoft YaHei）。页面标题 28px / 600；区块标题 16px / 500；紧凑弹窗标题 18px / 500；字段标签 13px / 400；正文、输入与按钮 14px；说明、警示、错误 12px，行高 1.8。普通高亮为正文色 / 500，只有可点击文字使用链接色。

控件高度 40px、圆角 10px；卡片圆角 16px；弹窗圆角 18px。菜单内紧凑按钮和提示文字保留 12–13px 变体；日期快捷项 34px。间距使用 4 / 8 / 12 / 16 / 24 / 32px。桌面内容铺满页面，左右留白 40px，手机 20px；不设置 1280px 内容宽度上限。

## 菜单与资料规则

顺序固定为：账号设置、创作主页、账户管理、团队管理、AI 水印设置、我的消耗明细、开具发票、联系客服；分隔线后是退出登录。交易记录和操作指南没有独立菜单入口。

- 企业级折扣是独立权益，与会员共存。昵称后显示盾牌图标及文字，不使用底色和边框；未开通时隐藏。
- 个人标准版后显示 `578天`。菜单里天数靠右。资料区余额只有数字，不加星钻图标；导航及账户管理的余额图标维持已有设计。
- 菜单的密码提示和余额卡使用同一灰绿色底色；提示操作右对齐，立即设置及稍后统一 12px；立即设置使用链接色。
- 充值中心位于余额下方，整行按钮，文字前有礼物图标；会员卡片不放管理按钮。
- 团队信息在团队管理中修改，不再出现在账号设置里。

## 交互及可访问性

顶部帮助菜单入口使用 `assets/new-home/circle-question-mark.svg`；产品手册使用 `book-open-text.svg`，联系我们与首页左下角复用 `support.svg`。两个同名标准图标来源为 Lucide（原附件路径无法读取），保留源码署名。

顶部帮助菜单由 `header-help.js` / `header-help.css` 组合 `.avatar-panel` 与 `.avatar-links`，直接使用头像菜单的表面和菜单行规则。`header-help.css` 将全部页面的帮助菜单单独设为 240px，并统一三个入口图标的 20px 大小与颜色透明度；进度环及完成态使用当前页面的 `--accent`，不修改头像菜单宽度；`new-home-account.css` 的首页头像定位外观兼容同页帮助菜单。`WorkspaceOnboarding.getState()` 返回当前场景、已完成数和实际总步数，`start()` 重播现有引导；进度保存在对应引导版本的 `-progress` 本地键中。组件目录中的 2/6 与 6/6 为隔离演示状态，不写产品引导记录。

`AccountUI.select()` 统一处理模型和筛选弹层。模型与筛选菜单均等于触发框宽度；模型简介悬停或键盘聚焦时显示。窗口边缘自动选择上下展开、约束高度并滚动。选中项使用灰底和勾选，无外边框。支持方向键、Home、End、Enter、Escape 和 Tab；关闭后合理恢复焦点。页面重绘、滚动越界及路由切换会关闭旧弹层。

`AccountUI.enhanceSelects()` 将 `select.au-field` 增强为相同菜单。原 select 隐藏但保留表单值，选择后触发原 change 事件。模板中必须给 select 唯一 ID 和可访问名称。

密码默认闭眼、不可见；点击后睁眼并显示内容。保留 `aria-label`、`aria-controls` 和 `aria-pressed`，图标不代替可访问名称。错误使用文字及 `aria-invalid`，不能只靠颜色提示。

弹窗使用原生 dialog，支持 Escape、关闭按钮和背景点击关闭。关闭按钮仅显示 ×，不加圆框或下划线。紧凑弹窗宽 460px、内容左对齐、操作靠右下；长规则和明细抽屉按内容扩展，窄屏允许滚动。头像菜单本身在矮窗口内部滚动。

AI 水印规则保留用户提供的完整原文及 `phantymovie水印规范` 链接，不因组件重构润色内容。组件目录只展示规则排版示例，明确标注完整文案以产品为准。我的消耗支持星钻和 API 两类；团队消耗及调拨不显示 API 成本。未接入 API 与没有调用记录使用不同空态。

## 开发使用

先在 `ui-kit.html` 查看实际状态与交互，再使用以下接口；页面负责业务组合和数据，不复制组件的样式或行为。主、子账号展示差异及申请星钻交互见设计规范；`sessionStorage` 中的 `phanty-account-view` 仅供原型切换，不能作为正式权限控制或登录实现。

```js
// 标题由组件转义；body/footer 为可信模板，动态值必须 escape。
const dialog = AccountUI.dialog({
  id: 'example-dialog', title: '开具发票', titleIcon: 'invoice',
  className: 'au-compact-dialog',
  body: '<p class="au-description">如需开具对公发票，请联系客服了解详情</p>',
  footer: '<button class="au-button is-secondary" data-center-close>关闭</button>'
});

AccountUI.select({
  trigger, id: 'example-select', mode: 'filter', value: 'all',
  options: [{value: 'all', label: '全部状态'}, {value: 'enabled', label: '启用'}],
  onSelect: value => updateFilter(value)
});
```

新增组件先加入公共文件，再在 `ui-kit.html` 补充默认、选中、禁用、错误、空态等适用状态。不要在业务页面重新绘制基础组件；页面文件只负责组合布局和业务行为。对外观的改动需同时检查组件目录和至少一个实际使用页面。原始安全表单 `as-*` 类是已接入的兼容接口，不要求为改类名重写业务流程。

顶部导航保留原有品牌视觉。进入账号页面时只隐藏中间菜单、在 Logo 左增加返回图标，不从组件库反向重置全站导航或画布。

## 验证与预览

运行：`node tmp/check-account-library.cjs`。覆盖菜单顺序及权益状态、共享资料模板、密码可见性、模型与筛选键盘选择、空态、表单校验、390 / 768 / 1024 / 1440px 布局边界、产品和预览弹窗的计算样式，以及真实账号和团队入口集成。

预览数据与业务限制：目录示例不保存实际账号资料。产品仍为本地交互预览，密码、短信、发票、支付和真实 API 均需服务接入；本次只统一现有界面与交互。菜单中客服二维码沿用既有产品内容。

搜索框聚焦只在外层容器显示中性灰边框，内部输入框不重复显示绿色轮廓；图标使用 `au-search-icon` 或直接 SVG，并通过 flex 垂直居中。

紧凑安全表单使用单一的 16px 容器间距；`as-form-field` 内部 gap 为 8px，margin 为 0，账号输入说明放在字段组内。`as-security-notice` 不再添加内边距和外边距；连续提示间距为 8px。

安全与资料表单直接使用 `au-field`，与组件库统一 40px 高、10px 圆角、8px 12px 内边距及 14px / 22px 文本。不再保留旧的 44px 输入框覆盖。验证码使用 `au-code-field`、`au-code-button` 内嵌操作，右侧预留 124px；确认说明使用 `au-consent`、`au-consent-copy` 三段辅助文案，段间距 8px，重点使用相同 `strong` 样式。

原灰底内容页标签规范已废除；页面 Tab 采用下划线样式。创作主页的发布、编辑、成功、预览和删除弹窗通过 `creator-center-active` 范围复用账号区域颜色、文字、关闭及按钮规范；该作用域不会改动其他工作区的同名弹窗。发布字段错误以弹窗内提示展示。

账户管理概览与组件库预览共用 `AccountUI.walletSummary(profile, summary, visible)`；`summary.total` 与 `summary.available` 使用团队调拨状态，并与菜单中团队余额保持一致。充值入口复用 `au-recharge-button`；金额是星钻数量，企业级折扣仅在独立权益开启时显示。

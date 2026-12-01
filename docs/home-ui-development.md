# 首页及导航页组件：开发参考

设计和验收先看 [使用规范](home-ui.md)，可交互示例见 [home-components-preview.html](../home-components-preview.html)。本文件说明当前代码的接入接口与作用域，不将本地示例动作描述为线上服务。

## 文件职责与加载边界

| 文件 | 职责 |
| --- | --- |
| `home-components.css` | `.new-home-preview` 下的共享变量和按钮、字段、搜索、排序/筛选、Tab、导航、卡片、菜单与弹窗基础外观；含已有页面的适配选择器。 |
| `home-components-preview.html` | 独立可交互组件目录；依赖 `account-components.css` 和 `account-components.js`，隔离演示数据。 |
| `new-home.html` / `new-home.js` | 首页及导航视图 DOM、路由和业务状态；加载共享 CSS、账号下拉增强器及各页面资源。 |
| `new-home.css`、`my-projects.css`、`team-library.css`、`movie-agent.css` 等 | 布局、专属状态及特殊控件的页面样式；独立 Agent iframe 内部控件不由共享 CSS 直接控制。 |
| `account-components.js` | `AccountUI.enhanceSelects(root)` 将原生 `<select>` 增强为触发器和菜单，保留原生值及 `change` 行为；属于现有复用依赖，不表示两套组件规范已合并。 |

业务页面中 `.new-home-preview` 为共享样式作用域；`new-home.html` 先加载页面/兼容层，再加载 `home-components.css`，因此修改样式需实际检查层叠、选择器优先级和页面变体。`index.html` 不加载这份 CSS；账号区域规范见 [账号开发参考](account-ui-development.md)，不要直接套用于此。静态文件通过本地 HTTP 服务预览，组件目录入口为 `/home-components-preview.html`，业务入口为 `/new-home.html`；端口随当前服务而定。

## 组件接口与实际使用

| 组件 | 类名 / 状态 | 使用位置与说明 |
| --- | --- | --- |
| 文字层级 | `home-ui-hero-title` / `home-ui-page-title` / `home-ui-section-title` / `home-ui-caption` | 仅定义字体和颜色；容器间距由页面决定。 |
| 按钮 | `home-ui-button` + `is-primary` / `is-primary-accent` / `is-secondary` / `is-outline`，可选 `is-pill`，原生 `disabled` | 示例页与业务弹窗；旧页面操作按钮另有共享适配选择器，不能仅凭元素不是 `home-ui-button` 就认定它未接入规范。 |
| 字段与搜索 | `home-ui-field`；`home-ui-search` 容器 + `home-ui-search-icon` + 原生输入 | 我的项目、一键成片、团队资产库、素材广场的搜索框；原生输入保留业务监听、占位和可访问名称。 |
| 排序/筛选 | `home-ui-sort-select au-scope` 容器 + 原生 `<select class="au-field">`；增强后的触发器 `home-ui-sort-trigger`，筛选再加 `is-filter`，菜单加 `home-ui-sort-menu` | 我的项目、项目阶段/时间、团队资产库的下拉；`is-filter` 只换图标，不更改筛选逻辑。普通菜单可能被挂到 `body`（在 `<dialog>` 内则挂到该弹窗），应对实际菜单节点加类而非仅依赖父容器。 |
| Tab | `home-ui-tab is-mode` + `mode-tabs` / `aria-selected`；`home-ui-tab is-sort` + `sort-tabs` / `aria-pressed`；`home-ui-tab is-category` / `aria-pressed` | 工作流/画布、优秀作品最新/热门、团队资产库及素材广场分类。预览页通过本地点击处理切换；业务页各自维护实际状态。模式滑块还依赖容器状态，例如示例的 `data-mode`。 |
| 导航 / 卡片 / 菜单 | `home-ui-nav-item`（`.active`）、`home-ui-card`（可选 `is-feature`）、`home-ui-menu-item` | 基础视觉接口；业务卡片和菜单仍可通过页面类做布局及专属状态。 |
| 弹窗 | `home-ui-dialog`；文字 `home-ui-dialog-title` / `-body` / `-label` / `-caption` / `-error`，字段 `home-ui-dialog-field` / `-select-trigger` / `-select-menu` | 表单默认宽度与页面变体定义在 CSS 开头；`.project-create-dialog.home-ui-dialog` 为创建变体，`.material-preview-dialog.home-ui-dialog` 为大图变体，通知中心另用 `home-ui-notice-dialog`。 |

下拉增强的实际步骤：页面先保留原生 `<select>` 及业务 `change` 监听；DOM 可用后调用 `AccountUI.enhanceSelects(root)`，再给生成的触发器加对应 `home-ui-sort-trigger`（筛选再加 `is-filter`），在菜单出现时给真实菜单节点加 `home-ui-sort-menu`。弹窗里的项目/分类下拉可给触发器加 `home-ui-dialog-select-trigger`、菜单加 `home-ui-dialog-select-menu`；新渲染的弹窗每次生成 DOM 后需重新增强。可对照 `new-home.js` 的 `.auto-filter` 和 `team-library.js` 的菜单接入。增强器创建的菜单挂到最近的 `<dialog>`，否则挂到 `body`；必须检查实际 DOM、键盘操作与原生 `change` 是否仍触发。

## 维护与验证

1. 修改共享外观优先编辑 `home-components.css`；页面私有布局或业务选择态留在所属 CSS。确认为共享标准的改动，同步更新 [使用规范](home-ui.md)、本参考及 `home-components-preview.html` 示例；不要让示例和业务页两个版本各自维护同一套样式。
2. 核对默认、悬停、选中、展开、焦点、禁用、错误等改动涉及的状态，并对至少一个实际使用页及组件预览做桌面/窄屏检查。涉及排序菜单需分别看触发器、弹层及挂载到 `body` 的菜单；涉及 Tab 需检查选中状态与实际内容对应。
3. 对脚本修改运行对应语法/行为检查，再检查 `git diff --check` 与相关文件诊断。不要把预览页的本地选择、保存反馈或申请演示当成真实服务调用。

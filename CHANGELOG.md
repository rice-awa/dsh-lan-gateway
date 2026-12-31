# 更新日志

## 0.10.0

- 适配 DeepSeek Harness 0.4.0 系列：扩展 `engines.dsh` 和 DSH peer 范围到 `^0.4.0-alpha.1`，保留已有 0.2/0.3 声明。支持 0.4.0 的 alpha、RC 及正式版范围，不声明 0.4.1 预发布版兼容。
- 开发依赖升级到 dsh 0.4.0-rc.2、Cordis 4.3.0、Schemastery 3.21.0，仍使用宿主提供的模块；网关业务逻辑和默认拒绝安全策略不变。
- 发布流程新增 main 的手动发版入口（版本与 tag 必须一致，不移动已有 tag），npm 和 GitHub Release 共用一次打包的产物。
- 验证：类型检查、260 项自动化测试、host/client 构建通过。在真实 DSH 0.4.0 的 alpha.1–alpha.3、rc.1–rc.2 隔离配置下安装候选 tgz，检查启动、未登录拒绝、TLS 登录、上游会话中继及插件配置页；未发起真实模型请求。

## 0.9.0

适配 dsh 0.3.0-rc.2。开发依赖整体升到 `0.3.0-rc.2`（`@deepseek-ai/cordis` 4.2.1、`cordis-plugin-loader` 1.2.1、`cosmokit` 1.10.1、`schemastery` 3.20.1，客户端 React 19.3 / `@types/react` 19.3），补齐 0.3 新拆出的 `@deepseek-ai/dsh-error` 开发依赖。`engines.dsh` 与 `dsh-settings` / `dsh-tools` peer 扩展为 `^0.2.0-rc.1 || ^0.2.1-rc.1 || ^0.2.2-rc.1 || ^0.2.3-alpha.2 || ^0.3.0-rc.2`；0.3.0-rc.2 与 0.2.3-alpha.2 都能通过 dsh 自身的 `evaluatePluginCompatibility`（0.1.7 仍被拒绝）。

**React 19 与客户端模块契约。** dsh 0.2.3-alpha.2 起 Web 客户端运行 React 19，`ui-slots` / `ui-primitives` / `ui-dockkit` 改为 `immediately` 动态插件，0.3.0 推荐 `<包名>/client` 说明符。卡片的源码对 `ui-slots` / `ui-primitives` 只做类型导入，运行时只用 `require('react')`、`require('react/jsx-runtime')` 与 `require('@deepseek-ai/dsh-client-ui-primitives')`；0.3.0 仍把根包名解析到同一份客户端导出，因此这里保留根名，避免破坏 0.2.0–0.2.2 的共享模块表。卡片没有使用 React 19 移除的 API，`plugins.bundle.config`、`configForms`、设置表单与工具注册接口在 0.3.0-rc.2 上均保持兼容，`src/` 一行未改。dsh 0.3.0 本身要求 Node 24.22.3。

**验证。** `pnpm typecheck`、`pnpm build` 与全量 259 项测试在 0.3.0-rc.2 依赖下通过；`tests/compatibility.test.ts` 的声明行扩为五条。构建产物 `lib/client.js` 的外部依赖仍是上述三项。

## 0.8.2

- 修正 `Origin` / `Referer` 的权威比较：Host 按来源 URL 的协议解析，反向代理保留 `Host: example.com:443` 时不再把浏览器发来的同源请求误判为跨站。`originMatchesHost` 现在与 dsh 自身的 `isSameAuthorityOrigin` 采用同一套端口归一化规则。
- 上游会话中继的日志 sink 抛错不再能把一次失败的换取变成未处理的 rejection；`cookie()` 的「不抛异常」约定因此不再依赖日志实现。
- `/lan-gateway/config` 快照与 `lan_gateway status` 增加 `relayError` / `relay last failure`，报告最近一次换取失败的原因（仅粗粒度原因，不含启动令牌），消除「状态显示中继已启用、所有转发请求却返回 502」的排障盲区。
- 入口 URL 的筛选抽成可单测的 `launchUrlFromEntries`，补齐 label、origin、path、userinfo、token 数量与非法输入等用例；实现改用 `new URL` + try/catch，去掉对 `URL.parse` 的 Node 版本依赖。
- README 安全模型同步两处现状：中继的启动令牌来源（dsh 0.2.3 起改为 `webserver/entry-url`），以及已安装 PWA 首页导航的 `sec-fetch-site` 例外。

## 0.8.1

- 修复 [#7](https://github.com/rice-awa/dsh-lan-gateway/issues/7)：开启 LAN 免密后，安卓 Chrome 安装的 PWA 可以从主屏幕打开。仅放行无 `Origin` 的 `GET /` 顶层文档导航，不放宽 API、写请求、管理路由或 WebSocket 的围栏。
- 修复 [#8](https://github.com/rice-awa/dsh-lan-gateway/issues/8)：转发时清理指向网关自身的 `Referer`，避免 dsh-agent-profiles 等插件在 `Host` 改写后误报跨站；保留不匹配的 `Referer`，供上游继续判定。
- 修复 [#9](https://github.com/rice-awa/dsh-lan-gateway/issues/9)：兼容 dsh 0.2.3-alpha.2 起的登录会话中继。沿用旧版 `connection.authenticatedUrl`，新版使用 dsh 的入口 URL 事件；换取失败且无现成上游会话时返回 502，不再中断宿主 Web 进程。

## 0.8.0

配置页改用 dsh 原生插件前端 UI，并适配 dsh 0.2.2-rc.1。

**表单换成平台的设置组件。** 卡片不再自绘输入框、下拉与按钮，而是用 `@deepseek-ai/dsh-client-ui-primitives` 的 `SettingsFormModel` + `SettingsForm` + `SettingsValueField` / `SettingsSecretField`，布尔字段用 `Switch`，枚举与三态字段用 `SegmentedControl`，状态徽标用 `Tag`——与 dsh-mnemon 等已安装插件同一套做法。字段仍然全部来自共享的 `FIELDS` 表（`SPECS` 由它派生），所以「卡片能渲染哪些键」与「宿主配置路由接受哪些键」不会分叉。

**写路径改为 `ctx.configForms`。** 读写成 dsh 自己的、带版本围栏的 per-entry 配置表单（`configForms.get('dsh-lan-gateway')`，注册用 `configForms.whileServed` 把关）：改动先暂存，点保存后一次性提交，冲突由 revision 围栏处理。这带来一处**行为变化**：配置不再只能从宿主机回环写——任何被 dsh 授权的浏览器（包括经网关登录的 LAN / 公网浏览器，它们骑共享上游会话）都能改本插件配置。登录密码不受影响，仍只走宿主机回环的 `/lan-gateway/password`。宿主的 `POST /lan-gateway/config` 为兼容旧版客户端保留，新卡片不再调用它。

**文案与样式。** 中英文案移入 `src/client/locale.ts`，注册为 locale 命名空间 `dshLanGateway`（`ctx.locale.register`），跟随 Settings → Language 切换；注册时声明 `locale:` 并把 `entryId` / `configForms` 通过 `inject` 注入。少量布局规则移入 `src/client/styles.ts`，一次性注入 `<style>`，随插件树卸载。`package.json` 的 `dsh.client.inject` 补上 `dsh-client-ui-renderer` / `dsh-client-ui-settings` / `dsh-client-locale` 三个加载期依赖。

**适配 dsh 0.2.2-rc.1。** 开发依赖整体升到 0.2.2-rc.1（`schemastery` 3.18.5 → 3.19.0，`dsh-settings` / `dsh-tools` 的 peer 随之带 `~3.19.0`）；`engines.dsh` 与两个 dsh peer 扩展为 `^0.2.0-rc.1 || ^0.2.1-rc.1 || ^0.2.2-rc.1`，三条 0.2.x 线都通过兼容性判定。客户端契约（槽名、`ConfigForms`、primitives 组件 props、locale 服务）在 0.2.1-rc.5 与 0.2.2-rc.1 之间未变。

**测试面。** 新增 `tests/stubs/ui-primitives.ts` 与 `vitest.config.ts` 别名：primitives 的 UI 依赖树（shiki、katex 等）不在本仓库安装，测试进程只加载桩，类型检查仍对真实类型。新增 3 项测试（`SPECS` 与 `FIELDS` 一一对应、`auto` / `false` 经平台 codec 仍可区分、注册带 locale 与注入面），测试总数 225 → 228。`pnpm typecheck`、`pnpm test`、`pnpm build` 全部通过；构建产物 `lib/client.js` 只 `require` `react`、`react/jsx-runtime` 与 `@deepseek-ai/dsh-client-ui-primitives` 三个外部模块。

## 0.7.4

适配 dsh 0.2.1-rc.5。`src/` 一行未改：`engines.dsh` 与 `@deepseek-ai/dsh-*` peer 仍为 `^0.2.0-rc.1 || ^0.2.1-rc.1`，rc.5 与它们处于同一个 0.2.1 版本元组，声明层面无需调整。

**依赖线更新。** 18 个 `@deepseek-ai/dsh-*` 开发依赖从 0.2.1-rc.1 升到 0.2.1-rc.5，类型检查与编译产物改为针对 rc.5 生成；`pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 同步指向 rc.5。

**测试面。** `pnpm typecheck`（两份 tsconfig）与全量 225 项测试在 0.2.1-rc.5 依赖上通过。运行时兼容性判定维持 0.7.3 的结论：rc.5 落在已声明的 peer 范围内，bundle 不会被 `evaluatePluginCompatibility` 跳过。

## 0.7.3

恢复 dsh 0.2.0 兼容。0.7.2 把 `@deepseek-ai/dsh-*` peer 收窄到 `^0.2.1-rc.1`，但 0.7.1 → 0.7.2 的 `src/` 一行未改——这次收窄只是声明层面的变化，却让 0.2.0 线在重启后失去整个插件。

**0.2.0 的判定读的是 peer，不是 `engines.dsh`。** dsh 0.2.0-rc.2 的启动评估器（`@deepseek-ai/dsh-app-boot` 的 `evaluatePluginCompatibility`）只比较 `@deepseek-ai/dsh-*` peer 范围；不满足时把 bundle 放进 `skippedBundles` 并继续启动，不报错也不提示。表现就是网关不监听、Plugins 页没有本插件的配置页，而 dsh 本身看起来一切正常。

**两处声明同时覆盖两条线。** `engines.dsh` 与 `dsh-settings` / `dsh-tools` peer 现在都声明 `^0.2.0-rc.1 || ^0.2.1-rc.1`。显式并集是必要的：普通 semver 规则下 `0.2.1-rc.1` 不属于 `^0.2.0-rc.1`，反过来 `0.2.0-rc.2` 也不属于 `^0.2.1-rc.1`。`cordis` / `schemastery` peer 同步放宽到 0.2.0 实际携带的 `^4.0.4` / `^3.18.4`（caret 仍然接纳 0.2.1 的 4.0.5 / 3.18.5）。开发依赖保持在 0.2.1-rc.1，类型检查针对最新线。

**验证。** 直接调用两套运行时的 `evaluatePluginCompatibility`：0.2.0-rc.2 与 0.2.1-rc.2 对新 manifest 都返回 `undefined`（兼容）。0.1.7 及更早版本仍不支持。

**测试面。** 新增 `tests/compatibility.test.ts`，把「两条 0.2.x 线都必须在 `engines.dsh` 与两个 dsh peer 里出现、且不得重新写入 0.1.7」钉成断言。测试总数 220 → 225。

## 0.7.2

适配 dsh 0.2.1-rc.1。**这是破坏性变更**：peer 收敛为 `@deepseek-ai/dsh-settings` / `dsh-tools` `^0.2.1-rc.1`，并新增 `engines.dsh: ^0.2.1-rc.1`；0.1.7 与 0.2.0 线不再支持。

**兼容性声明改用 `engines.dsh`。** 0.2.1 起 dsh 在安装和启动时优先读取插件 manifest 的 `engines.dsh` 判定兼容性，只有未声明时才回退到逐个 `@deepseek-ai/dsh-*` peer 范围。0.7.x 此前没有该字段；现在显式声明 `^0.2.1-rc.1`（覆盖 0.2.1-rc.2 及后续 0.2.x），声明即唯一判据。实测 0.2.1-rc.2 启动时本插件不再被兼容性检查跳过。

**移除 `@deepseek-ai/dsh-invariants` 开发依赖。** 0.2.1 移除了运行时 invariant 插件及各包的 `./invariant` 导出；本插件从未导入该包。

**依赖线更新。** `@deepseek-ai/cordis` 4.0.4 → 4.0.5，`cordis-plugin-loader` 1.0.5 → 1.0.6，`cosmokit` 1.8.5 → 1.8.6，`schemastery` 3.18.4 → 3.18.5，其余 `@deepseek-ai/dsh-*`（含 `dsh-client-ui-renderer`、`dsh-cordis-client-runner`）同步到 0.2.1-rc.1。

**修复：经网关保存配置时，响应被自己的重启掐断。** 0.7.0 允许宿主机浏览器经网关管理配置后，保存任何影响监听器的字段都会走「先写 settings，再同步重启监听器」的路径；重启调用 `closeAllConnections()`，把承载这次保存响应的连接一并销毁。结果是值已经写入、卡片却显示「保存未生效」（实测 `POST /lan-gateway/config` 报 `ERR_EMPTY_RESPONSE`，服务端配置已是新值）。现在配置路由先写出响应再执行 reconcile，`running` 按保存后的 `enabled` 报告；`LanGateway.close()` 在 `CLOSE_GRACE_MS`（1 秒）内等待在途 HTTP 响应完成再强制关闭，WebSocket 升级仍然立即断开。启动失败改由下一次读取的 `lastError` 反映——重启本身会关闭当前连接，无法在同一响应里回传。新增 1 项集成测试：响应在途时关闭监听器，客户端仍收到完整响应；测试总数 219 → 220。

**测试面。** `pnpm typecheck`（两份 tsconfig）与全量 220 项测试在 0.2.1-rc.1 依赖上通过；另在隔离 `DSH_HOME` 中用 dsh 0.2.1（rc.2 运行时）做端到端验证：网关登录与跳转、共享上游会话中继、`/api/remote.mux` WebSocket 升级、`plugins.bundle.config` 配置页渲染、经网关的配置读取与保存、改密（旧密码立即失效）。0.2.1 新增的 `--host` 与 `--tls-cert` / `--tls-key` 不改变网关的定位：网关仍向 `127.0.0.1` 转发，改用 dsh 原生绑定时应关闭网关（README 已注明）。

## 0.7.1

桌面版里保存网关配置不再被自己的围栏拒之门外。桌面应用的界面不是从 `http://127.0.0.1:<port>` 提供，而是从自定义来源 **`dsh-app://app`** 提供，每个非静态路径都走一条桥（`@deepseek-ai/dsh-desktop-host` 的 `forwardWebRequest`）转发到回环主机，转发时**删掉 `host` / `origin` / `cookie` / `sec-fetch-site`**，只补回 dsh 自己的宿主会话 Cookie。于是桌面卡片**读**配置（GET，本就不带 Origin）一切正常，而**保存**（POST）到达 `/lan-gateway/config` 时既没有 Origin、方法又不是只读——`isTrustedConfigRequest` 里那条「写操作必须带 Origin」把每一次保存都判成 403，界面上就是卡片自带的错误行原文 `request refused: this route answers same-origin loopback requests only`；改密路由共用同一道围栏，症状一模一样。这是一个「能读、不能写」的死卡片，而且只发生在宿主机用户自己身上。

**围栏改为与 dsh 对齐。** dsh 面对同一个桥用的规则是 `isTrustedApiRequest`（`@deepseek-ai/dsh-host-webserver`）：Host 必须是回环或受信权威、`sec-fetch-site: cross-site` 直接拒、**Origin 存在时才比较它与 Host**。本插件的围栏此前比它更严——严到把桌面版用户挡在门外。现在同样是三条：Host 回环、拒绝跨站、带 Origin 时必须与 Host 匹配；Origin 缺失则放行。

**安全上没有让步。** 本机非浏览器客户端本来就能同时自设 Host 与 Origin（`curl -H 'Origin: http://127.0.0.1:<port>'`），那条规则从未拦住它；而浏览器侧的防线仍在——跨站页面要么带 `sec-fetch-site: cross-site`，要么带一个不指向本 Host 的 Origin（跨源重定向与 sandbox 帧留下的是字面量 `null`，同样不匹配），两者依旧 403。逐网关那条路径完全不变：网关对 `/lan-gateway*` 前缀的 403、以及对宿主机本机浏览器（回环来源 + 回环权威）的放行都照旧。0.5.5 的 QVD 加固把「写操作必须带 Origin」写进了验收表第 10 行，当时唯一的写入方还是普通浏览器；桌面桥的出现让该行不再成立，`docs/security/qvd-2026-57410-fix-plan.md` 里已就地标注。

**测试面。** `tests/start-guard.test.ts` 第 10 行改成**相反**的断言（桌面桥形状：回环 Host + POST 无 Origin → 放行），并补两条：无 Origin 的写操作在非回环 Host、或自称 `sec-fetch-site: cross-site` 时仍拒；`dsh-app://app`、`null`、端口不符的 Origin（写操作）仍拒。`tests/integration/management-plane.test.ts` 新增 2 项，用真实 `apply()` 的配置路由与改密路由各跑一次「桌面桥形状」的保存。测试总数 215 → 219。

## 0.7.0

宿主机上经网关访问时，**插件卡片不再是死的**。此前 `/lan-gateway/*`（配置路由与改密路由）由网关一律 403、绝不转发，设计前提是「管理面只能从原生 loopback 监听器进」。这在实践里制造了一个陷阱：宿主机用户自己的日常入口就是网关地址（`https://127.0.0.1:3081`），打开 Plugins 页看到的是一张「无法读取网关配置 · 远程请改用 lan_gateway 工具」的卡片——文案还说你是远程，而你就在本机。

**放行的条件是两个，缺一不可**：TCP 来源为 loopback **且** 浏览器地址栏写的是回环权威（`127.0.0.1` / `localhost` / `::1`）。来源那一项是远程客户端伪造不了的；地址那一项则挡住受信 TLS 终止代理的部署——那里所有请求的 TCP 来源都是代理自己的回环地址（来源分级只认 `socket.remoteAddress`，不信任 `X-Forwarded-For`），只看来源等于对所有远程浏览器重新开门，而它们报的 Host 是公网域名/IP，因此仍被拒。放行的请求照样要过网关会话门与 CSRF 围栏，再以改写后的 loopback Host 交给插件自己的回环同源围栏——也就是原生卡片走的同一条路。**WebSocket 升级不在放行之列**，该前缀下没有任何路由是升级目标，依旧一律拒。远程（LAN / 公网 / 反代之后）与宿主机的局域网 IP、域名入口行为完全不变：403，管理走 `lan_gateway` 工具。

**卡片文案分流。** 读配置失败时不再笼统地说「远程请改用工具」：网关对该前缀的拒绝是固定的 `403` + `forbidden`，卡片据此区分「网关拒绝了你（你不在宿主机回环上）」与「这个接口根本读不到」，前者给出可执行的指引（用 `127.0.0.1` 或 `localhost` 在宿主机上打开本页，或用工具），不再对坐在宿主机上的用户说他是远程。

**配置页从「官方插件位」搬到本插件自己的配置槽（适配 dsh 0.2）。** 此前卡片注册进 Plugins 页的 `plugins.item` 列表槽——dsh 明说那个槽是**官方**设置页占用的（一个 host-plane 命名空间配一个 companion 包），bundle 自己的配置该去 `plugins.bundle.config` / `plugins.row.config`。于是它被列进「官方」分组，看起来像个官方插件。现在按包名 `@riceawa/dsh-lan-gateway` 注册进 **`plugins.bundle.config`**（dsh-mnemon、dshmarket 用的同一套机制），配置就渲染在本插件自己的页面上，标题、图标、面包屑由 Plugins 页绘制。该槽只渲染 `view: 'page'`，卡片随之变成纯页面主体：去掉自绘的折叠标题栏与单行摘要（`summary` 返回 `null`），顶部改成监听状态 + 「未保存」标记；密码栏、字段表、保存/放弃、读不到配置时的两种文案分流都照旧。写路径不变——`plugins.bundle.config` 的 owner props **根本不带** host 的 `ConfigPageForm`（只有 `plugins.row.config` 的页面会拿到 `form.state` / `form.mutate`），所以卡片继续走自己的 loopback 路由，管理面依旧只在宿主机回环上可写。

**客户端入口适配 dsh 0.2 的模块契约。** `@deepseek-ai/dsh-client-runtime` 这个包 0.2 已从底座里消失（npm 也止步 0.1.1-rc.2），`ClientContext` 不复存在——浏览器插件的 `apply(ctx)` 现在收的是 cordis 的 `Context`（`import type { Context } from '@deepseek-ai/cordis'`）。`ctx.slots` 的服务声明改由 `@deepseek-ai/dsh-client-ui-renderer/client` 提供（0.2 里 renderer 才是安装槽注册表的那一方），因此 typecheck 的 devDeps 一并抬到 **0.2.0-rc.2**（与桌面版 nightly 实际内置版本一致），并补上 renderer 类型。`package.json` 的 `dsh.client.inject: ["@deepseek-ai/dsh-client-runtime"]` 一并删掉：那是**包行**级联列表而非 cordis 服务表，该名字在 0.2 的 boot graph 里已无对应行（缺失只会被静默跳过），留着是死引用；`tsdown.config.ts` 的 `PLATFORM_MODULES` 也据 0.2 的真实 seed 表（React、cordis、`dsh-client-store`、`dsh-client-ui-slots`、`dsh-client-ui-primitives`、`dsh-client-ui-dockkit`）清掉了 `dsh-client-web-react`、`dsh-client-schema-form`、`dsh-client-runtime/client` 三个不存在或已消失的名字。卡片前端仍只需 `react` / `react/jsx-runtime` 两个 seed，`immediately: true` 保留（模块副作用要抢在任何 RPC 生成 id 之前跑，UUID shim 靠它）。

**测试面。** 注册契约那组测试改写为：槽名必须是 `plugins.bundle.config`、`key` 必须是包名 `@riceawa/dsh-lan-gateway`、`label` thunk 随 `plugins.item` 一起退场、Host 不再 served 时撤销注册——把「又挂回官方插件位」钉成测试失败。测试总数 216 → 215（删掉 label thunk 一项）。

**测试面。** `tests/request-policy.test.ts` 新增 4 项覆盖新的 `isLoopbackAuthority`（端口有无、IPv6 拼写、公网与畸形权威一律拒、以及 `evil.com@127.0.0.1` 这类「URL 能解析出回环主机名但其实不是纯权威」的写法）；`tests/integration/gateway.test.ts` 新增 4 项：本机浏览器放行并确认 Host 被改写、放行仍受会话门约束（无 cookie → 302）、loopback 来源但 Host 为公网域名仍 403、本机来源的升级请求仍 403；`tests/settings-card.test.ts` 新增 2 项覆盖「网关自己拒绝」的判定。测试总数 206 → 216。

## 0.6.2

修正 0.6.1 卡片上的密码状态徽标：**缺字段不再当成「未设置」**。0.6.1 发布后当场复现了一个版本错配场景——页面刷新后浏览器拿到新卡片，而正在运行的 dsh web 仍是旧宿主（本机实测：宿主进程 19:15 启动，新 bundle 21:32 落盘），旧宿主的快照里根本没有 `passwordSet` 字段，卡片把它读成 `false`，于是对一个正在运行、且按守卫必然已设密码的网关显示「未设置」并附上「未设置密码时网关拒绝启动」的红色告警。现在徽标是三态：`true` = 已设置、`false` = 未设置（红色告警）、**字段缺失 = 状态未知**，并提示「宿主端没有报告密码状态，重启 dsh web 后生效」，提交路径也早已对同一错配给出明确文案。`passwordStatus()` 是这条判定的纯函数，测试从 204 → 206。

## 0.6.1

改密码不再只能让模型调工具。**Plugins 页的插件卡片顶部新增「登录密码」栏**：状态徽标显示「已设置 / 未设置」，两个密码框（新密码、再次输入），点「修改密码」直接覆盖原密码。旧密码不回显、也不要求输入——界面只报告密码是否存在，`~/.dsh/lan-gateway/state.json` 里只有 scrypt 哈希与盐，接口从不把哈希、盐、明文乃至长度发给浏览器。改完立即生效：递增会话代次，旧密码失效，所有已登录会话与已建立的 WebSocket 一并作废。

**为什么是独立路由。** 密码不是配置键：它不写进 profile 条目，也绝不能出现在 `--dump-config` 里。因此新增 `POST /lan-gateway/password`，与 `/lan-gateway/config` 共用同一道围栏（Host 必须为回环、拒绝跨站、写操作必须带与 Host 匹配的 `Origin`）；网关对本插件整个 `/lan-gateway*` 前缀一律 403，所以远程浏览器仍然只能用 `lan_gateway` 工具。请求体为 `{"password": "..."}`，成功返回与配置路由同一份快照再加 `passwordSet` 布尔值。改密逻辑抽成 `applyPassword`，与工具的 `set-password` **共用同一份实现**：递增代次、首次设密码时重新 reconcile「已启用但无密码」的意图，两个入口不会再分叉。

**该路由只设置、不清空。** 清空密码按设计会停掉监听器，卡片上放一个能悄悄掐断远程访问的按钮是陷阱；清空仍走 `lan_gateway set-password`（密码留空即清空）。密码最小长度抽到 host 与 client 共享的 `MIN_PASSWORD_LENGTH`，卡片表单与服务端路由读同一个常量，卡片放行的草稿不会被 400 拒绝。

**测试面。** `tests/integration/management-plane.test.ts` 新增 9 项：覆盖原密码后旧密码失效、代次递增、响应不回泄明文/哈希/盐、读路径只报告 `passwordSet`、过短密码 400 且旧密码仍然有效、空值与非字符串被拒、非 POST 405、非回环 Host 403、无 settings 服务时仍可改密、以及首设密码对「待启用」意图的 reconcile。`tests/settings-card.test.ts` 新增 5 项覆盖密码草稿闸门（长度、确认、空表单）。测试总数 190 → 204。

## 0.6.0

适配 dsh 0.1.7 对 settings 服务的重写。**这是破坏性变更**：peer 收敛为 `@deepseek-ai/dsh-settings` / `dsh-tools` `^0.1.7-rc.2 || ^0.2.0-rc.1`，0.1.2–0.1.5 线不再支持（两份 API 的配置语义不同——引用 vs 值——混在一份代码里会显著放大守卫判断出错的风险）。两条线都已验证：`pnpm typecheck` 与全量 190 项测试在 0.1.7-rc.2 与 0.2.0-rc.2 上均通过。

**插件卡片迁移到 Plugins 页（0.1.7 的槽改名）。** 0.1.7 移除了按 settings 命名空间派发的 `settings.plugin.item` 槽：Host 侧的写入路径修好之后，界面上依旧没有任何入口，卡片根本不挂载。现在客户端按官方约定注册进 Plugins 页的 `plugins.item` 列表槽（`label` 随浏览器语言、`order` 决定位置；`view: 'summary'` 渲染单行摘要，`view: 'page'` 渲染页面主体），并用 `configForms.whileServed(['dsh-lan-gateway'])` 把注册挂在 Host 真正 served 该条目之后——没有 Loader 条目时每次保存都会 409，此时卡片干脆不出现，而不是出现一张写不进去的死卡片。槽契约改为从 `@deepseek-ai/dsh-client-ui-plugin-manager/client` 以 `import type` 取用（官方文档指定的方式，运行时不引入该包）：上游再改槽名会在 `pnpm typecheck` 报错，而不是卡片静默消失。

**Host 侧适配 0.1.7 的 settings 重写。** `settingsScope` / `SettingsProvider` / `settings.register(ns, Config, { base })` 全部被移除，`ctx.inject(['settings'], ...)` 回调第一句就抛 TypeError，`settingsAttached` 永远为 false：卡片保存返回 409，`lan_gateway enable` / `disable` 退化成只写内存、重启即丢。现在 `Config` 每个字段都是 `.volatile()`（0.1.7 只把 volatile 字段投影进表单，其他路径一律 `not volatile`），配置一律经 `readConfig()` 解引用读取——volatile 字段在 `apply` 里是 `createVolatile` 引用而非值，直接读会拿到对象、`JSON.stringify` 渲染成 `{}`，fail-closed 启动守卫会因此判一个恒真的对象。写入按 **profile 条目 id** 寻址（id 取自 `ctx.fiber.entry?.options.id`，写入走 `settings.update(entryId, patch)` / `settings.mutate(entryId, ops)`），并监听 `loader/volatile-update` 重新 reconcile；没有条目 id 时（无 Loader）才退回内存意图与 409。

**Windows 上的测试隔离。** `os.homedir()` 在 Windows 上不读 `HOME` 而读 `USERPROFILE`，而 management-plane 测试只重定向了 `HOME`：在 Windows 上它读写的是开发者真实的 `~/.dsh/lan-gateway/state.json`，同文件前面的用例刚设过密码，后面「应当还没有密码」的断言必然失败，并且会真的轮换真实 cookie secret、改写真实 state 文件。现在两个变量一起重定向并还原，全量测试在 Windows 上首次全绿。

**测试面。** `tests/settings-card.test.ts` 新增卡片注册契约的回归测试：槽名必须是 `plugins.item`、条目 id 为 `dsh-lan-gateway`、`label` 是随浏览器语言变化的 thunk、Host 不再 served 时撤销注册——把 0.1.7 那次槽改名从「静默消失」变成测试失败。测试总数 186 → 190。

## 0.5.5

一轮架构复审的修复，覆盖 C1–C6 / D1–D14。与 0.5.4 的 G 系列不同，这一轮既有行为缺陷，也有结构清理：请求判定从 `LanGateway` 中拆出，配置契约收敛到一处，运行意图不再有两个真相源。

**会话与生命周期缺陷（P1）。** 改密码时，`handleLogin` 会在 scrypt 校验**之前**读取代次，校验用掉的时间里代次若已前进，登录仍按旧代次签发 cookie，等于为一次已作废的凭据发了一张新票。现在登录前后各取一次代次，不一致即拒绝签发。WebSocket 握手同理：握手在途时改密或 `disable`，此前那条连接仍会 splice，销毁流程追不到它。现在 splice 前后各检查一次代次与关闭标志，中途作废的连接直接关闭。

**运行意图统一到一个写入点。** 此前「网关是否该跑」有两个真相源：卡片写的 `enabled` 与工具 `enable` / `disable` 写的 `manualOverride`，后者存在时压过前者且永不复位。后果是工具启用过的网关，卡片关不掉；卡片启用的网关，工具关掉后重启又回来了。现在 `setRunIntent` 是唯一入口：settings 服务挂载时写 `enabled` 字段（卡片也写这个字段），未挂载时才退回内存标志。首设密码也不再让「待启用」的意图卡死——凭证补齐后按同一意图重新 reconcile，未表达过意图则不启动。

**配置保存改为字段补丁。** 卡片此前提交整份表单，服务端按 schema 校验后整体替换 settings section。这会把 schema 默认值写进用户 section，让它们从此压过组合层——`cookieName` 就是这样被重置的：组合层里自定义的 cookie 名，只要在卡片上改了任何一个无关字段，就回落到 `dsh_gw_auth`，已有登录 cookie 全部失效。未知键同样被写进 section。现在保存走 `mutate` 的 `set` / `unset`：只写提交过的字段，空值走 `unset` 使其重新继承组合层，未知键被丢弃并在响应里列出。

**登录 POST 纳入同站围栏。** 此前只有转发路径校验 Origin，签发会话的登录不校验——跨站表单可以消耗受害者来源地址的登录额度。登录用一套更宽的规则 `loginOriginAllowed`：仍接纳不带 Origin 的 curl / CLI 提交，但拒绝 `Sec-Fetch-Site: cross-site` 与和 Host 不符的 Origin。

**上游会话中继的 WebSocket 错误路径。** 上游以非 101 应答握手时（例如会话已失效返回 401），node 既不触发 `upgrade` 也不触发 `error`，客户端挂在一个永远不会应答的 socket 上。现在非 101 直接回给客户端，并在 401 时丢弃中继会话，否则一个只走 WebSocket 重连的底座会永远重放一条死会话。

**结构清理。** 请求判定（路径归一化、归属前缀、登录与同站围栏、三个头部变换）移入 `src/request-policy.ts`，成为对字面 `RequestHead` 的纯函数，可脱离 socket 测试；`LanGateway` 只保留 socket、生命周期与 splice。卡片字段模型移入零依赖的 `src/config-fields.ts`，host 侧由它派生 `OPTIONAL_CONFIG_KEYS` 与 `CONFIG_FIELD_KEYS`，「哪些键存在」与「哪些键空了要清」不再各有副本。`UpstreamSession.peek()` 删除，头部改写不再为「响亮拒绝」多绕一步。生命周期副作用全部走串行队列，配置保存、改密与工具调用不再可能交错。

**其余修复。** `setPassword` 改用异步 scrypt，不再阻塞与 dsh 共用的事件循环（`state.ts` 的该函数因此变成异步）。状态查询不再有写副作用：`tlsStatusLine` 此前调用 `loadOrCreateSelfSigned`，网关停用、证书又不存在时，一次 `status` 就会生成 RSA 密钥并写盘；现在用只读的 `readSelfSignedStatus`。删除死代码：`parseFormBody`、`verifyCookie`、`COOKIE_NAME`，以及 `limited` 的三段未接线路径（限流拒绝现在直接在 POST 上渲染提示，不再经 `?limited=1` 绕一圈）。`revokeSession` 改为接受注入时钟，与其他时间边界函数一致。`READ_ONLY_METHODS` 与配置保存的跨站判定合并到 `request-policy.ts` 一处。

**测试面。** 新增 `tests/request-policy.test.ts`（判定缝的纯函数覆盖）、`tests/integration/management-plane.test.ts`（真实 `apply()` + 真实 `SettingsProvider`，覆盖工具与卡片交替启停、未编辑字段与未知键的保留、清空后继承、拒绝不可启动配置）、`tests/integration/session-races.test.ts`（改密落在登录与握手途中的竞态，以及上游非 101 应答）。`process.env.HOME` 在测试内重定向到临时目录，`state.ts` 与 `tls.ts` 都在调用时解析 `homedir()`，因此测试不再触碰插件真实文件。测试总数 117 → 186。

## 0.5.4

一轮针对 0.5.x 实现细节的代码复审修复，清单见 [docs/security/audit-2026-09-19-fix-list.md](docs/security/audit-2026-09-19-fix-list.md)。八项来自 G1–G8（四项与上游会话设计耦合，四项为独立的小缺陷），另四项为复审时记录、发布前重新评估后一并处理的条目（G9–G12）。

归属路径判定改为路由归一化。`isOwnedPath` 原先对 `req.url` 做原始字符串前缀匹配，而 dsh 的路由层用 `new URL(...).pathname` 取路径、WHATWG 会折叠点段。两者在 `/foo/../lan-gateway/config` 上分歧：网关判为不归属而放进中继，dsh 归一化后正好命中插件自己的 `/lan-gateway/config` 路由——而该路由只要求 Host 是回环，网关恰恰把 Host 改写成回环。结果「网关从不转发自己的管理面」这条不变式不成立。现在归属、登录、登出三处判定统一用归一化路径，转发仍走原始 `req.url`。

客户端 `dsh-auth-*` Cookie 不再能遮蔽中继会话。`attachUpstreamSession` 把中继会话追加在客户端 Cookie 之后，上游取第一个同名段，于是一个客户端自带的同名 Cookie（典型来源是 dsh 签名密钥被重置后遗留的旧 Cookie）会一直压住中继那条：验签失败 → 上游 401 → 网关按 401 启发式丢弃中继会话 → 下个请求重新换取 → 又被压住。转发前先剥离该命名空间，中继持有的成为唯一一条。

上游 `Set-Cookie` 不再原样回传。dsh 唯一签发 Cookie 的路由是 `GET /?token=` 的交换，透传等于让已通过网关门的客户端把「骑共享会话」升级为「提取一条持久会话」。现在响应转发时剥离 hop-by-hop 头，并剥离 `set-cookie` 中的 `dsh-auth-*`（其他路由的 Cookie 仍透传）。

中继日志不再记录 launch token。`acquiring session from ${url}` 把整条带 `?token=` 的 URL 打进日志，那是个 bearer 凭据。

另外四项：`RateLimiter.prune()` 此前无调用者，一次性来源的桶永久驻留，现在按窗口清扫并加了桶表上限；`verifyPassword` 改用异步 scrypt，不再让登录尝试阻塞与 dsh 共用的事件循环；客户端提供的 `X-Forwarded-*` / `Forwarded` 转发前删除；`fe80::/10` 判定此前只覆盖 `fe80::/16`，改为按前 10 bit 判定。

复审时记录、发布前重新评估后一并处理的四项。**登出改为定向撤销**：此前登出只签发一条立即过期的 Cookie，会话本身仍然有效，其副本在到期前一直可用。现在登录时在 Cookie 载荷里加一个 128 位随机 id，登出把该 id 写进持久化的撤销名单并关闭这条会话建立的 WebSocket，其他设备不受影响；`rotate-secret` 仍是作废全部会话的手段，改密递增代次同理。名单只需存活到它所指 Cookie 到期为止，写入与加载都剔除过期条目。**自签证书到期后自动换发**：`loadOrCreateSelfSigned` 此前只要文件能解析就复用，而浏览器对过期证书是硬拒绝，于是证书一过期就再也进不去，只能人工 `tls-regenerate`。现在启动时解析 `notAfter`，已过期即换发并记 warning。默认有效期仍为 825 天：398 天限制只约束链到平台预装根的证书，Apple 明确豁免用户或管理员自行添加的根，自签证书正属此类，而 825 天在 Apple 对 TLS 服务器证书给出的上限之内；依据已写进配置项文档。**归属判定接纳尾斜杠**：`/__logout/` 此前不被识别为登出路径，既不登出也不报错，而是转发出去落到 SPA fallback。`pathOf` 在归一化之后去掉结尾斜杠，归属、登录、登出三处判定对两种拼写给出一致结论。**监听器改为双栈**：`listen(port, '0.0.0.0')` 只监听 IPv4，`::1` 与 `fe80::/10` 两条分类分支在实际部署中不可达。现在不指定 host，主机具备 IPv6 时绑定 `::`（IPv4 客户端以 `::ffff:a.b.c.d` 到达，分类器本来就会拆掉该映射），没有 IPv6 时退回 `0.0.0.0`；日志与 `status` 报告实际绑定的地址。

## 0.5.3

修掉明文代理入口下的登录死循环。声明了 `trustedTerminator`、但那个代理只做明文用户鉴权（浏览器以 `http://` 访问代理）时，密码输对了也会立刻弹回 `/__login`。

原因是 `trustedTerminator` 被无条件当成加密入口，登录 cookie 一律加 `Secure`；浏览器拒收明文 http 上的 Secure cookie，会话在登录跳转之间就没了。

新增 `secureCookies` 配置项显式覆盖该属性，留空 = 自动（原来的推断规则）。设置页对应「自动 / 始终 Secure / 不加 Secure」三档。`lan_gateway status` 现在报告实际生效的属性，以及声明的代理属于 TLS 还是明文入口。

同时补上共享会话中继的日志：中继从不抛异常（换取失败就退回匿名转发），导致「cookie 名字不对」「上游不可达」「底座根本没有浏览器会话」三种情况在日志里长得一模一样。现在 `UpstreamSessionRelay` 接了 `ctx.logger`，每次换取都记录结果，失败时列出上游实际返回的 cookie 名字。顺带修掉一处小失效：`authenticatedUrl()` 瞬时不可用时不再把已持有的会话丢掉（那会以匿名身份转发、必然 401），而是继续用仍可能有效的会话。

## 0.5.2

修掉共享上游会话中继的 cookie 匹配。0.5.0 / 0.5.1 装在 dsh ≥ 0.1.2-rc.1 上时，网关自己的登录能过，但每个转发请求都被上游 401，浏览器只看到：

```
dsh web authentication required; reopen the URL printed by dsh web.
```

插件原先用 `dsh-auth-=` 这个前缀去找上游签发的会话 cookie，而 dsh 实际签发的名字是 `dsh-auth-<base64url(sha256(authority))>`，前缀后面永远跟哈希而不是 `=`，匹配必然为空。令牌换取本身是好的（`GET /?token=…` 确实发出、也拿到了 `Set-Cookie`），只是那条 cookie 在这一步被丢弃，转发请求全部以匿名身份发出。现在改为「名字以 `dsh-auth-` 开头且后面还有内容」。

同一失效域还修掉一个启动竞态：`listenerKey` 把「中继是否可用」计入重启判据。监听器若早于 `connection` 服务启动（因此没有中继），会在服务挂载后自动重启，而不是一直匿名转发、状态里却写着 relay active。

新增 `tests/upstream-session.test.ts`，用真实回环 HTTP 服务端跑完整换取链路（集成测试注入的是假会话对象，正好绕过了这段）。

## 0.5.1

修掉加载失败。0.5.0 及更早装在 dsh ≥ 0.1.2-rc.1 上会让整个 plugin tree 起不来：

```
Error: dsh: plugin tree failed to load: ...
SyntaxError: The requested module '@deepseek-ai/dsh-settings' does not provide an export named 'settingsNamespace'
```

`@deepseek-ai/dsh-settings` 从 `0.1.2-rc.1` 起删掉了 `settingsNamespace()` 这个品牌化辅助函数（命名空间改为 `register()` 内部校验的普通字符串字面量），旧插件在 ESM 链接期就失败。cordis 的 include 一旦失败会连坐整棵树，所以表现是所有插件都起不来，而报错点看着像隔壁插件的名字。

0.5.1 移除了该导入，运行时行为不变：新旧版本的 `register()` 都按同一个 `NAMESPACE_PATTERN` 校验并原样接受这个字面量。因此 0.5.1 在 `0.1.0-rc.6` 到 `0.1.5-rc.2` 的底座上都能加载。

## 0.5.0

默认拒绝模型的加固版本，针对 QVD-2026-57410（DSH Web API 的 Host 信任缺陷）。

- 移除 `authRequired`，认证恒为必需。所有来源——loopback、LAN、公网——都要出示网关会话；LAN 免密改为显式 `lanPasswordless`，默认关闭。
- 新增共享上游会话中继。
- 未设密码一律拒绝监听。

## 从 v0.4 及更早升级

1. 把底座升到 dsh ≥ 0.1.2-rc.1（含 QVD-2026-57410 的上游修复）。低于该版本插件仍能跑，但 `lanPasswordless` 会拒绝启用。
2. 配置里写过 `authRequired: false` 的删掉它。想要 LAN 免密就改成 `lanPasswordless: true`。
3. 以明文（无 TLS）运行且从未设过密码的，升级后 `enable` 会拒绝。先启用 TLS / 声明 `trustedTerminator` / 显式 `allowInsecurePlaintext: true` 之一，再 `lan_gateway set-password`。
4. 曾以「免密 + 伪造 Host」形态暴露过的实例，按可能已失陷处置：轮换模型和系统凭据，检查有没有未知登录会话。

一步到位的迁移示例（HTTPS 自签名 + LAN 免密）：

```yaml
- id: dsh-lan-gateway
  config:
    enabled: true
    tlsEnabled: true
    tlsMode: self-signed
    # 证书 SAN 覆盖所有接入方式。Tailscale 走 100.64.0.0/10（CGNAT），
    # 按默认 lanCidrs 归为 internet，仍需密码登录。
    tlsSelfSignedHosts: localhost,my-host,192.168.1.20,100.99.1.2
    lanPasswordless: true
```

首次以 `https://<主机名|LAN-IP|Tailscale-IP>:3081` 访问会看到自签名证书警告（预期）。证书在首次启用 TLS 时生成一次并持久化到 `~/.dsh/lan-gateway/tls/`；若已有一张旧证书，必须用 `lan_gateway tls-regenerate` 重新签发，新的 `tlsSelfSignedHosts` 才会进 SAN。

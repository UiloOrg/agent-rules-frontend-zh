# agent-rules-frontend-zh

前端规则：样式、组件、文档与示例、国际化、页面结构、浮层、移动端、骨架屏与状态组件。

## 安装

作为父仓子模块安装：

```bash
git submodule add https://github.com/UiloOrg/agent-rules-zh.git docs/agents
git submodule update --init --recursive
```

只挂载本主题：

```bash
git submodule add https://github.com/UiloOrg/agent-rules-frontend-zh.git docs/agents/frontend
```

规则按 frontmatter `description` 发现；同一 workspace 只挂载一种语言版本，不要同时挂载多语言规则仓。

## 贡献与治理

- 规则格式：使用英文 kebab-case 文件名；frontmatter 仅使用 Agent Skills 字段（`name`、`description`、`license`、`compatibility`、`metadata`、`allowed-tools`），`metadata` 仅字符串键值；`name` 必填且唯一（推荐英文 kebab-case，可按语言本地化），`description` 写做什么 + 何时使用；单文件不超过 25 KB。
- 提交前运行 `uilo-agents-md check --only rules`；外部提交使用 `git commit -s`（DCO 1.1）。
- 所有公开规则变更须提交全部已支持语言公开仓的配对 PR；英文仓完成翻译与配对评审后再开放。
- 不接受凭据、内部基础设施、私有配额、真实用户信息或未发布产品参数；安全问题按 [SECURITY.md](https://github.com/UiloOrg/agent-rules-zh/blob/main/SECURITY.md) 私密上报。
- 完整流程见中文主仓 [CONTRIBUTING.md](https://github.com/UiloOrg/agent-rules-zh/blob/main/CONTRIBUTING.md)。

## 许可证

- 规则文档与 README：CC BY 4.0，见 [LICENSE](LICENSE)。
- 脚本与配置：MIT，见 [LICENSE-CODE](LICENSE-CODE)。
- 归属（TASL）：UiloOrg contributors，https://github.com/UiloOrg/agent-rules-frontend-zh。

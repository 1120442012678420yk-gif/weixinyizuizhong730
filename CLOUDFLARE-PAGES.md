# Cloudflare Pages 填写清单

在 GitHub 完成第一次提交、确认仓库已经显示 `main` 后，再回到 Cloudflare：

| Cloudflare 字段 | 填写内容 |
| --- | --- |
| 项目名称 | `weixinyizuzizhong` |
| 生产分支 | `main` |
| 框架预设 | `None` |
| 构建命令 | `exit 0` |
| 构建输出目录 | `public` |
| 根目录 | 留空 |

如果“生产分支”仍然为空：

1. 确认 GitHub 仓库不是空仓库。
2. 确认仓库左上角已经显示 `main`。
3. 刷新 Cloudflare 页面。
4. 仍未出现时，返回仓库选择页面并重新选择 `weixinyizuzizhong`。

不要选择 `React (Vite)`，不要填写 `npm run build`，不要填写 `dist`。

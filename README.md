# 角色设定作品集

这是针对 **GitHub + Cloudflare Pages** 整理的纯静态网站版本。

- 仓库共 52 个文件，约 9.92 MiB。
- 最大文件约 2.63 MiB，不需要 Git LFS。
- 网页发布目录是 `public/`，其中已经包含顶层 `index.html`。
- 20 个大体积 PNG 已转换为 WebP；桌面原始素材没有被修改。

## 第一步：在 GitHub 创建 `main` 分支

Cloudflare Pages 的 Git 集成必须从已经存在的远端分支部署。空 GitHub 仓库没有分支，所以 Cloudflare 的“生产分支”下拉框会是空的。

不需要提前单独创建分支。第一次在 GitHub 提交文件时，GitHub 会自动创建 `main`：

1. 打开你的 GitHub 仓库 `weixinyizuzizhong`。
2. 选择 **Add file → Upload files**。
3. 打开本项目文件夹，上传文件夹里面的全部内容：
   - `public/`
   - `scripts/`
   - `.gitattributes`
   - `.gitignore`
   - `package.json`
   - `README.md`
   - `CLOUDFLARE-PAGES.md`
   - `start-server.ps1`
   - `打开网页.cmd`
4. 不要上传外层文件夹，也不要上传 ZIP。
5. 在页面底部填写提交说明，例如 `Initial website`。
6. 点击 **Commit changes**。

提交成功后，GitHub 仓库页面左上角会显示 `main`。如果 Cloudflare 页面仍然看不到它，刷新页面；仍未出现时，返回上一步重新选择该 GitHub 仓库。

也可以通过 Git 命令上传：

```bash
git init
git add .
git commit -m "Initial website"
git branch -M main
git remote add origin https://github.com/你的用户名/weixinyizuzizhong.git
git push -u origin main
```

## 第二步：配置 Cloudflare Pages

回到截图中的“设置构建和部署”页面，填写：

| 设置 | 正确值 |
| --- | --- |
| 项目名称 | `weixinyizuzizhong` |
| 生产分支 | `main` |
| 框架预设 | `None` |
| 构建命令 | `exit 0` |
| 构建输出目录 | `public` |
| 根目录 | 留空 |

注意：

- 不要选择截图中的 `React (Vite)`。这个仓库已经是编译完成的静态站点，不需要重新执行 Vite。
- 输出目录填写 `public`，不要写 `/public`，也不要填写 `dist`。
- `exit 0` 是 Cloudflare 官方针对无需构建的静态 HTML 项目推荐的构建命令。

点击 **保存并部署** 后，Cloudflare 会直接发布 `public/` 中的文件。

## 本地检查与预览

需要 Node.js 18 或更高版本：

```bash
npm run check
npm run preview
```

Windows 用户也可以双击 `打开网页.cmd`。

## 项目结构

```text
.
├─ public/                  # Cloudflare Pages 发布目录
│  ├─ index.html
│  ├─ _headers
│  ├─ assets/
│  ├─ characters/
│  ├─ fonts/
│  ├─ gallery/
│  ├─ scenes/
│  ├─ titles/
│  └─ videos/
├─ scripts/                 # 本地检查与预览
├─ CLOUDFLARE-PAGES.md      # Cloudflare 快速填写清单
├─ package.json
├─ start-server.ps1
└─ 打开网页.cmd
```

## 官方参考

- [Cloudflare Pages：Git 集成](https://developers.cloudflare.com/pages/get-started/git-integration/)
- [Cloudflare Pages：部署静态 HTML](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/)
- [GitHub：上传文件](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository)

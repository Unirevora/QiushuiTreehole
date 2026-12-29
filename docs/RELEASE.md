# 秋水（QiushuiTreehole）发版说明

发布脚本复用 `bun run verify`，先并行检查格式、Lint、类型和测试，通过后并行构建浏览器验收页与用户脚本，最后校验产物，再通过 [GitHub CLI](https://cli.github.com/) 创建 GitHub Release 并上传产物。浏览器交互由 Codex 内置浏览器单独验收，步骤见 [测试指南](TESTING.md)。

脚本的 `@updateURL` 与 `@downloadURL` 固定指向 GitHub Release 的 `releases/latest/download/QiushuiTreehole.user.js`，因此安装后的自动更新只依赖 GitHub。发布校验会拒绝更新地址不符合该值的产物。

## 首次配置

1. 安装依赖：

    ```bash
    bun install
    ```

2. GitHub Release 默认使用 GitHub CLI 的登录状态：

    ```bash
    gh auth login
    ```

    也可以在 `.env` 中填写具有仓库写权限的 `GITHUB_TOKEN`（可从 `.env.example` 复制模板）。脚本会将它作为 `GH_TOKEN` 传给 GitHub CLI。`.env` 已被 Git 忽略，不要把真实令牌提交到仓库。

3. 发布提交必须带 GPG 签名，因此需要一把可用的密钥，并让 Git 找到 GPG：

    ```bash
    gpg --list-secret-keys --keyid-format=long   # 确认密钥存在
    git config --global gpg.program "C:/Program Files/Git/usr/bin/gpg.exe"
    git config --global user.signingkey <密钥指纹>
    ```

    密钥的邮箱要与 `git config user.email` 一致，GitHub 才会把提交显示为「已验证」。发布脚本在无人值守的情况下运行，所以密钥不能依赖交互式输入口令。

## 每次发版

版本号的唯一来源是 `package.json`；Vite 会把它自动写入用户脚本的 `@version`。完整发布成功后，脚本会自动把补丁版本加一，例如从 `1.1.0` 推进到 `1.1.1`。如果下一版需要升级次版本或主版本，直接手动修改 `package.json` 即可。

发版时：

1. 运行 `bun run release`。如果 `CHANGELOG.md` 不存在，或没有当前版本的条目，脚本会在文件顶部生成 `## [x.y.z] - YYYY-MM-DD` 草稿并结束。
2. 补充草稿中的发布说明。若标题写着「未发布」，正式发布前将其改成实际发布日期，供更新检查的备用查询识别。最新一条 changelog 的版本必须与 `package.json` 一致，该条目会成为 GitHub Release 说明。
3. 正式发布前，脚本会确认同版本尚未正式发布，再自动暂存 `CHANGELOG.md`，并执行 `git commit -S -m "👷 ci: Vx.y.z"`。因此，运行命令前已经暂存的改动会进入同一个 GPG 签名提交；除 `CHANGELOG.md` 外的未暂存改动不会被加入。签名失败时脚本直接中止，不会发布未签名的提交。
4. 发布脚本不要求工作区干净。已有草稿 Release 时会继续发布。`--dry-run` 仅读取更新日志，缺少当前版本说明时会报错，不改写日志、提交、推送或访问 GitHub 发布接口。只需代码和构建验收时可直接运行 `bun run verify`。
5. 如需先演练代码检查、测试和构建：

    ```bash
    bun run release -- --dry-run
    ```

6. 正式发布：

    ```bash
    bun run release
    ```

正式发布依次完成以下操作：

1. 为 changelog 和已有暂存改动创建 GPG 签名提交；签名失败即中止。
2. 用 `bun run verify` 检查格式、Lint、类型和全部测试，构建 `dist-web/` 验收页与 `dist/` 用户脚本。
3. [产物校验](../scripts/verify-artifact.ts) 检查版本、匹配页面、权限、注入时机、禁用子框架、复制功能和演示样例残留，并确认两个更新地址指向 GitHub 的 `releases/latest/download/` 稳定地址。
4. 把当前分支推到 `origin`。这一步必须早于创建 Release：`gh release create` 的标签默认打在远端分支顶端，提交没推上去时标签会落后于发布提交。
5. 创建或更新 `qiushui-v<版本号>` GitHub Release 草稿，上传 `QiushuiTreehole.user.js`，并用 `--target` 把标签明确指向发布提交。原有 `v<版本号>` 标签用于保留上游版本记录。
6. 将 GitHub Release 从草稿发布为正式版本。
7. 将 `package.json` 的补丁版本加一，作为下一次发布的版本。

如果在第 5 步之前失败，GitHub Release 会留在草稿状态；修复问题后重新运行 `bun run release` 即可续发。

## 可配置项

复制 `.env.example` 创建 `.env`，再在本地填写：

- `GITHUB_TOKEN`：具有仓库写权限的令牌；未配置时使用 `gh auth login` 的登录状态。
- `GITHUB_REPOSITORY`：GitHub 仓库的 `owner/name`，默认为 `Unirevora/QiushuiTreehole`。

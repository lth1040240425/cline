# 企业二开开发环境说明

本文档记录当前仓库在 Windows 环境下跑通 MVP-0 基线时使用的环境、命令和已知问题。

## 1. 已验证环境

- 操作系统：Windows 10/11。
- 仓库路径：`E:\gitee\cline`。
- 项目要求：`.nvmrc` 为 `lts/*`。
- 本机全局 Node：检测到 `v24.14.0`，不建议直接用于当前依赖安装。
- 已验证 Node：`v22.22.2`。
- 已验证 npm：`10.9.7`。

当前为了避免修改全局 Node，使用了独立 Node 目录：

```powershell
C:\Users\Admin\.codex\tools\node-v22.22.2-win-x64
```

## 2. 推荐 PowerShell 环境变量

在运行 npm 命令前，建议先设置：

```powershell
$nodeDir = Join-Path $env:USERPROFILE ".codex\tools\node-v22.22.2-win-x64"
$cacheDir = Join-Path $env:USERPROFILE ".codex\npm-cache"
$prebuildDir = Join-Path $env:USERPROFILE ".codex\tools\prebuilds"

$env:PATH = "$nodeDir;$env:PATH"
$env:npm_config_cache = $cacheDir
$env:npm_config_better_sqlite3_local_prebuilds = $prebuildDir
```

`better-sqlite3` 的预编译包已缓存到：

```powershell
C:\Users\Admin\.codex\tools\prebuilds\better-sqlite3-v12.6.2-node-v127-win32-x64.tar.gz
```

原因：npm 安装脚本自动下载该预编译包时出现过 `Request timed out` 和 `ECONNRESET`，手动缓存后可绕过本地 C++ 编译。

## 3. 已跑通命令

```powershell
npm install
cd webview-ui
npm install
cd ..
npm run protos
npm run check-types
npm run compile
npm run package
npx vsce package --allow-package-secrets sendgrid --out dist/cline-enterprise-dev.vsix
```

生成的 VSIX：

```powershell
dist\cline-enterprise-dev.vsix
```

## 4. 仓库远程与分支

已配置远程：

```text
origin:   git@github.com:lth1040240425/cline.git
upstream: https://github.com/cline/cline.git
```

已建立本地分支：

```text
main
upstream-main
enterprise/dev
enterprise/release/mvp
```

## 5. 已知问题

### 5.1 全局 Node 版本过高

使用全局 `v24.14.0` 安装依赖时，`better-sqlite3` 未能拿到可用预编译包，并回退到 `node-gyp` 本地编译。当前机器缺少可用 Python 3 和 C++ 编译工具，导致安装失败。

处理方式：

- 使用 Node 22 LTS。
- 预缓存 `better-sqlite3` 的 Windows x64 预编译包。

### 5.2 Chromium 下载失败

`puppeteer-chromium-resolver` 在安装过程中尝试下载 Chromium `1621549`，出现过解压失败或缓存目录不完整：

```text
end of central directory record signature not found
chrome.exe is missing
```

npm 安装最终仍返回成功，但后续如果运行浏览器相关 E2E，需要清理并重新下载：

```powershell
Remove-Item "$env:USERPROFILE\.chromium-browser-snapshots\chromium\win64-1621549" -Recurse -Force
```

### 5.3 WSL 中 `buf` 找不到 `node`

`npm run lint:proto` 通过 bash 执行时，WSL 侧出现过：

```text
/mnt/e/gitee/cline/node_modules/.bin/buf: 15: exec: node: not found
```

当前 `compile` 和 `package` 最终返回成功。后续若要彻底消除该提示，需要让 WSL 环境也能找到 Node，或调整 proto lint 在 Windows 下的执行方式。

## 6. MVP-0 验证结果

- 依赖安装：通过。
- Protobuf 生成：通过。
- 类型检查：通过。
- lint：通过，存在 WSL `buf` 找不到 `node` 的环境提示。
- 本地构建：通过。
- Webview 生产构建：通过。
- VSIX 生成：通过，输出 `dist\cline-enterprise-dev.vsix`。


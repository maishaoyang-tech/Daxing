# 导视交互网站｜GitHub 上传教程

这个包是纯前端项目，可以用 GitHub 保存源码、协作更新，并用 GitHub Pages 给同事直接打开交互网站。

包内已包含自动发布配置：`.github/workflows/deploy.yml`。不需要自己安装服务器，也不需要上传 `dist`。

## 方法一：只用网页上传（最简单）

### 1. 新建仓库

1. 登录 GitHub，点击右上角 **＋ → New repository**。
2. 仓库名建议填写：`yongding-signage`。
3. 选择 **Public**，点击 **Create repository**。

### 2. 上传源码

1. 进入仓库，点击 **Add file → Upload files**。
2. 解压本压缩包，把解压后的**全部文件和文件夹**上传到仓库根目录。
   - 要包含 `.github` 文件夹，里面有自动发布配置。
   - 不要只上传 ZIP，GitHub 不会替你解压。
   - 不需要另外创建 `dist`、`node_modules` 或 `.env`。
3. 点击 **Commit changes**。

### 3. 开启网站发布

1. 进入 **Settings → Pages**。
2. 在 **Build and deployment → Source** 中选择 **GitHub Actions**。
3. 打开仓库顶部的 **Actions**，等待 `Deploy signage website` 显示绿色完成。
4. 回到 **Settings → Pages**，页面顶部会显示网站地址，通常为：

```text
https://你的用户名.github.io/yongding-signage/
```

把这个网址发给同事，就能直接打开交互模型。

## 方法二：命令行上传

在解压后的项目根目录执行：

```bash
git init
git add .
git commit -m "导视交互模型初版"
git branch -M main
git remote add origin https://github.com/你的用户名/yongding-signage.git
git push -u origin main
```

然后按方法一第 3 步，在 **Settings → Pages → Source** 中选择 **GitHub Actions**。

## 同事协作更新

### 网页更新

进入仓库 **Add file → Upload files**，上传修改后的同名文件并 **Commit changes**。每次更新到 `main` 分支后，GitHub 会自动重新发布网站。

### 命令行更新

```bash
git pull
git add .
git commit -m "更新导视模型"
git push
```

### 邀请同事

进入 **Settings → Collaborators → Add people**，添加同事的 GitHub 账号。

## 打不开时检查

1. **Actions 是否全部绿色完成**；红色时先点进去看错误。
2. **Settings → Pages → Source 是否为 GitHub Actions**。
3. 仓库默认分支是否为 `main`，发布配置是否位于 `.github/workflows/deploy.yml`。
4. 第一次发布可等待几分钟再刷新；不要手动把本地文件路径或 Kimi 预览地址发给同事。

## 包内不包含

- `node_modules`：上传后由 GitHub 自动安装依赖。
- `dist`：上传后由 GitHub 自动执行 `npm ci` 和 `npm run build` 生成。
- `.env`：避免配置或密钥被公开。

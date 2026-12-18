# ChatGPT · 雪晶 ❄️

**给 Windows 桌面版 ChatGPT 加一段银紫龙娘启动动画。** 全身展翼、紫瞳苏醒、掌心聚能，最后进入 ChatGPT。开场约 8.3 秒，1080p / 60 fps，含立体声音效和短暂闪光。

**[下载完整 ZIP](https://github.com/ggbond-gpt/ChatGPT-startup-animation/archive/refs/heads/main.zip)**　·　[查看开场视频](media/Intro.mp4)　·　[从源码构建](#从源码构建)　·　[反馈问题](https://github.com/ggbond-gpt/ChatGPT-startup-animation/issues)

![雪晶启动动画的展翼、睁眼、聚能和标题四个镜头](Preview.jpg)

## 三步使用

1. 安装并确认能打开 Microsoft Store 的 ChatGPT 桌面版。推荐 Windows 10 22H2 或 Windows 11，需要 .NET Framework 4.8 及系统 H.264 / AAC 播放支持。
2. 点击上方 **下载完整 ZIP**，或在 GitHub 选择 **Code → Download ZIP**。将压缩包**全部解压**到固定文件夹，保留 `SnowBoot.exe` 和旁边的 `media` 文件夹。
3. 在 ChatGPT 托盘菜单中选择退出，确认后台也已退出。双击 **SnowBoot.exe**。以后用这个入口启动即可。可右键创建桌面快捷方式，保留原目录中的程序和视频。

也可以直接克隆，下载完成后双击仓库根目录中的 `SnowBoot.exe`。

```powershell
git clone https://github.com/ggbond-gpt/ChatGPT-startup-animation.git
```

正常使用无需安装 Git、Python、Node.js 或 FFmpeg。启动器无需管理员权限，无自启动、常驻服务或额外托盘图标。预编译程序未做代码签名。请确认下载来源，也可自行编译。删除解压目录和自己创建的快捷方式即可卸载。

## 播放规则

- 只有通过 **SnowBoot.exe** 冷启动 ChatGPT 才会播放。官方入口保持原样。ChatGPT 已在后台运行时会直接唤起应用，切换窗口、打开智能伙伴不会触发动画。
- 动画窗口跟随 ChatGPT 主窗口的内容区域，保留标题栏。拖动或调整大小时重新定位，最小化、关闭或跳过会结束播放。画幅不一致时可能有黑边。
- 开场结束后若界面还在加载，会切换到 6 秒一轮的静音画面。启动器最多等候主窗口 30 秒，随后最多播放和等待约 45 秒。动画中的百分比表示分镜进度。
- 单击画面跳过。动画获得焦点时可按 **Esc** 或 **空格** 跳过，按 **M** 切换开场声音。

在解压后的目录打开 PowerShell，即可单独预览，无需退出或启动 ChatGPT。

```powershell
.\SnowBoot.exe --preview
```

## 常见问题

| 现象 | 处理方法 |
| --- | --- |
| 点击后直接进入 ChatGPT | 先完全退出后台的 ChatGPT，再用雪晶入口启动。只关闭聊天窗口可能保留后台进程。 |
| 提示找不到 ChatGPT | 确认 Windows 开始菜单中有 Microsoft Store 安装的 ChatGPT。启动器按应用名称和 OpenAI 发布者标识识别，暂不支持网页版、浏览器安装的 PWA、macOS 或 Linux。 |
| 画面短暂露出原图标 | 雪晶是独立的窗口覆盖程序。它等待主窗口出现再对齐，无法保证遮住系统绘制的第一帧。 |
| 预览黑屏或没有声音 | 确认完整解压，检查系统能否播放 `media/Intro.mp4`。Windows N 版可检查媒体功能包。等待段无声。 |
| 能播放却进入不了聊天页面 | 用官方入口检查客户端本身的登录和网络状态。单击动画即可跳过等待。 |

启动器通过 Windows 应用列表查找桌面版，检查当前会话中的 ChatGPT 进程、窗口大小及响应情况。使用 Windows UI Automation 检查文档内是否出现输入框或导航控件，连续两次满足条件后判定界面就绪。它不读取聊天文字、不截图、不向外发送信息。此判断无法确认网络就绪，客户端更新也可能影响识别。

## 从源码构建

Windows 上安装 .NET Framework 4.8 后，在仓库根目录运行以下命令，会重新生成根目录的 `SnowBoot.exe`。

```powershell
.\build.ps1
```

| 文件 | 用途 |
| --- | --- |
| [src/SnowBoot.cs](src/SnowBoot.cs) | C# / WPF 启动器、进程和窗口检测 |
| [media](media) | 启动器直接使用的 Intro.mp4、Wait.mp4 和 Wait.jpg |
| [work](work) | 三张角色图、分镜渲染脚本和音乐合成源码 |
| [SHA256SUMS.txt](SHA256SUMS.txt) | 仓库内预编译程序和播放资源的 SHA-256 校验值 |

开发者可运行 `Start-Process .\SnowBoot.exe -ArgumentList '--detect' -Wait -PassThru` 检测应用注册情况。退出码 0 表示找到应用，2 表示未找到，9 表示识别失败。`--check` 只检测进程，退出码 10 表示已运行，11 表示未运行。

### 重新渲染

在 Windows 上准备 Python 3、NumPy、Node.js、npm 以及含 libx264 的 FFmpeg。确保 `ffmpeg` 位于 PATH 中。默认使用 Segoe UI 和微软雅黑。以下命令从仓库根目录执行，输出到 `work/Cinema`，不会覆盖播放器正在使用的成片。

```powershell
python -m pip install numpy
npm install --prefix work
New-Item -ItemType Directory -Force work/Cinema
python work/score.py
node work/Cinema.cjs Intro ffmpeg
node work/Cinema.cjs Wait ffmpeg
```

确认效果后，将生成的三个同名媒体文件复制到 `media` 即可使用。修改后的文件校验值会发生变化。

## 开源许可

启动器、构建脚本、动画渲染与配乐代码采用 [MIT](LICENSE)。角色素材、动画和音乐采用 [CC BY 4.0](MEDIA-LICENSE.md)，可署名分享和改编。角色立绘由生成式工具辅助制作。

这是独立的爱好者项目，未修改 ChatGPT 安装文件。ChatGPT 和 OpenAI 商标归各自权利人所有。本项目与 OpenAI 无隶属关系，也未获其官方背书。

## English quick start

Download the [complete ZIP](https://github.com/ggbond-gpt/ChatGPT-startup-animation/archive/refs/heads/main.zip), extract everything, quit ChatGPT including its background process, then run **SnowBoot.exe**. Keep the **media** folder next to the executable. Use this launcher for future cold starts. The original shortcut stays unchanged. Run `SnowBoot.exe --preview` for a standalone preview. Windows only, for the Microsoft Store desktop app. The intro includes sound and brief flashes. Click to skip.

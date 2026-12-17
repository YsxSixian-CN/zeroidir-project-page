# ZeroIDIR 课程 Project Page

ZeroIDIR 论文的课程展示，包含论文图片的并排滑动对比、方法分步说明、Gamma 曲线、表格结果解读和 15 秒结果短片。

- 原论文：[CVF 会议论文](https://openaccess.thecvf.com/content/CVPR2026/papers/Jiang_ZeroIDIR_Zero-Reference_Illumination_Degradation_Image_Restoration_with_Perturbed_Consistency_Diffusion_CVPR_2026_paper.pdf) · [arXiv](https://arxiv.org/abs/2605.11435)
- 原作者实现：[JianghaiSCU/ZeroIDIR](https://github.com/JianghaiSCU/ZeroIDIR)
- 站点地址：[GitHub Pages](https://ysxsixian-cn.github.io/zeroidir-project-page/)

## 本地预览

从本目录运行 `python -m http.server 4173`，打开 `http://127.0.0.1:4173/`。网页使用 HTML、CSS 和原生 JavaScript。源文件位于仓库根目录，GitHub Pages 使用 `main` 分支根目录。所有页面所需资源都在 `assets/`。

## 结果与素材

- 首页夜景使用论文图 1 中同一场景的 Input 与 Ours 图版。视觉对比使用论文图 4 的 LSRW、BAID、SICE 三行，分别取每行的 Input、Ours、Reference。图像取自 CVF 公开版 PDF 的嵌入 JPEG，图像署名归原作者及有关数据集。
- 实验解读采用论文表 1 和表 5，其中差值由网页根据论文数值整理。配对基准的 PSNR、SSIM、LPIPS 与本作业的单图亮度分布统计含义各异。
- `python tools/pixel_audit.py` 重新计算公开图版中的平均亮度、暗像素占比和亮像素占比，需要 Pillow。固定 Gamma 分别为 0.65、0.65 和 1.8，分别用于低光、逆光和曝光样例。亮度使用 RGB 加权值，阈值为低于 0.2 或高于 0.9。三个面板独立按像素数归一化。
- `python tools/make_reel.py` 重新生成对比视频与封面，需要 Pillow、imageio-ffmpeg 和一套可用的中文字体。动画使用上述图版原素材，字幕文件位于 `assets/results-reel.vtt`。
- Gamma 曲线是按公式绘制的教学示意。网站展示的 ZeroIDIR 恢复结果均为原作者公开图版。


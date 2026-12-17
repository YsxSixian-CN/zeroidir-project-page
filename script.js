"use strict";

for (const wipe of document.querySelectorAll("[data-wipe]")) {
  const range = wipe.querySelector('input[type="range"]');
  const paint = () => {
    wipe.style.setProperty("--split", range.value + "%");
    range.setAttribute("aria-valuetext", "分界线在 " + range.value + "%");
  };
  range.addEventListener("input", paint);
  paint();
}

function initTabs(attribute, render) {
  const buttons = [...document.querySelectorAll("button[data-" + attribute + "]")];
  function select(button) {
    for (const option of buttons) {
      option.setAttribute("aria-selected", String(option === button));
      option.tabIndex = option === button ? 0 : -1;
    }
    document.getElementById(button.getAttribute("aria-controls")).setAttribute("aria-labelledby", button.id);
    render(button.dataset[attribute]);
  }
  for (const [index, button] of buttons.entries()) {
    button.addEventListener("click", () => select(button));
    button.addEventListener("keydown", event => {
      let next;
      if (event.key === "ArrowRight") next = (index + 1) % buttons.length;
      else if (event.key === "ArrowLeft") next = (index - 1 + buttons.length) % buttons.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = buttons.length - 1;
      else return;
      event.preventDefault();
      select(buttons[next]);
      buttons[next].focus();
    });
  }
}

const cases = {
  low: { dataset: "LSRW · 低光增强", title: "暗部的线条", ratio: "3/2",
    note: "观察栏杆和远处建筑。输入的暗部压缩了亮度差，复原结果把阴影中的结构分开。" },
  back: { dataset: "BAID · 逆光增强", title: "背光处的颜色", ratio: "3/2",
    note: "观察建筑正面和明亮天空的交界。复原结果提亮了门窗和墙面，同时保留原场景的明暗层次。" },
  over: { dataset: "SICE · 曝光校正", title: "亮部的轮廓", ratio: "375/211",
    note: "观察浅色墙面和周围植被。降低过亮区域的亮度，有助于把相邻物体的轮廓区分开。" }
};
const caseWipe = document.querySelector("#case-wipe");
const caseInput = document.querySelector("#case-input");
const caseResult = document.querySelector("#case-result");
let currentCase = "low";
function updateCase() {
  const example = cases[currentCase];
  const mode = document.querySelector('input[name="reference"]:checked').value;
  const label = mode === "restored" ? "ZeroIDIR" : "参考图";
  caseWipe.style.setProperty("--ratio", example.ratio);
  caseInput.src = "./assets/" + currentCase + "-input.jpg";
  caseInput.alt = example.dataset + "的输入图像";
  caseResult.src = "./assets/" + currentCase + "-" + mode + ".jpg";
  caseResult.alt = example.dataset + "的" + label;
  document.querySelector("#case-result-label").textContent = label;
  document.querySelector("#case-dataset").textContent = example.dataset;
  document.querySelector("#case-title").textContent = example.title;
  document.querySelector("#case-note").textContent = example.note;
}
initTabs("case", key => {currentCase = key; updateCase();});
for (const choice of document.querySelectorAll('input[name="reference"]')) {
  choice.addEventListener("change", updateCase);
}
updateCase();

const stages = {
  split: {
    title: "把曝光和纹理拆开",
    text: "Retinex 把退化图像分成反射分量与光照分量。校正主要作用于光照，反射分量提供纹理和结构线索。",
    formula: "I<sub>d</sub> = R<sub>d</sub> ⊙ L<sub>d</sub>",
    description: "退化图像由反射分量与光照分量逐像素相乘"
  },
  gamma: {
    title: "用两支 Gamma 适应不同区域",
    text: "AGCM 预测随位置变化的 Gamma 图和融合权重，并用直方图损失约束校正后的光照分布。校正得到的光照与反射分量相乘，得到供扩散模型使用的中间图像。",
    formula: "Ī<sub>d</sub> = R<sub>d</sub> ⊙ L̄<sub>d</sub>",
    description: "校正后的中间图像由反射分量与校正后的光照分量逐像素相乘"
  },
  diffusion: {
    title: "从已有场景出发恢复细节",
    text: "PCDM 把校正图同时用作条件和一个伪中间噪声状态。训练时，一致性损失约束复原图经前向扩散后仍与该中间状态相符，给反向去噪提供约束。",
    formula: "Ī<sub>d</sub> ≈ x<sub>t*</sub>",
    description: "校正图被视为伪中间噪声状态"
  }
};
initTabs("step", key => {
  const step = stages[key];
  document.querySelector("#step-title").textContent = step.title;
  document.querySelector("#step-description").textContent = step.text;
  const formula = document.querySelector("#step-equation");
  formula.innerHTML = step.formula;
  formula.setAttribute("aria-label", step.description);
});

const gamma = document.querySelector("#gamma");
const graph = document.querySelector("#gamma-chart");
const ctx = graph.getContext("2d");
function drawGamma() {
  const value = Number(gamma.value);
  const x0 = 53, y0 = 259, w = 390, h = 206;
  document.querySelector("#gamma-output").value = value.toFixed(2);
  document.querySelector("#gamma-caption").textContent = "输入亮度 0.25 对应输出 " + Math.pow(0.25, value).toFixed(3);
  ctx.clearRect(0, 0, graph.width, graph.height);
  ctx.fillStyle = "#f1f5ef";
  ctx.fillRect(x0, y0-h, w, h);
  ctx.strokeStyle = "#cfd9cb";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const nx = x0 + w*i/4, ny = y0 - h*i/4;
    ctx.beginPath();
    ctx.moveTo(nx,y0); ctx.lineTo(nx,y0-h);
    ctx.moveTo(x0,ny); ctx.lineTo(x0+w,ny);
    ctx.stroke();
  }
  ctx.strokeStyle = "#7a8f80";
  ctx.setLineDash([6, 5]);
  ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x0+w,y0-h); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = "#315844";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  for (let i = 0; i <= 160; i++) {
    const x = i/160;
    const px = x0+w*x, py = y0-h*Math.pow(x,value);
    if (i === 0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
  }
  ctx.stroke();
  ctx.fillStyle = "#315844";
  ctx.beginPath(); ctx.arc(x0+w/4, y0-h*Math.pow(.25,value), 5, 0, 2*Math.PI); ctx.fill();
  ctx.font = '15px system-ui,"Microsoft YaHei",sans-serif';
  ctx.fillStyle = "#4a5d4f";
  ctx.fillText("输出亮度",x0,33);
  ctx.fillText("输入亮度",x0+w-60,294);
  ctx.fillText("0",x0-12,y0+15);
  ctx.fillText("1",x0+w-3,y0+18);
  ctx.fillText("1",x0-17,y0-h+5);
}
gamma.addEventListener("input", drawGamma);
for (const [id, next] of [["set-brighten","0.65"],["set-neutral","1"],["set-dim","1.8"]]) {
  document.getElementById(id).addEventListener("click", () => {gamma.value = next; drawGamma();});
}
drawGamma();

const benchmark = {
  LOL: [
    ["ZeroIDIR",20.874,0.811,0.167],["LightenDiff",20.190,0.809,0.182],["AGLLDiff",19.836,0.806,0.192]
  ],
  LSRW: [
    ["ZeroIDIR",18.823,0.563,0.301],["LightenDiff",18.388,0.525,0.313],["AGLLDiff",17.359,0.544,0.359]
  ],
  MIT5K: [
    ["ZeroIDIR",20.327,0.806,0.151],["LightenDiff",21.248,0.799,0.181],["AGLLDiff",8.938,0.622,0.316]
  ]
};
const datasetSelect = document.querySelector("#benchmark");
datasetSelect.addEventListener("change", () => {
  const dataset = datasetSelect.value;
  const values = benchmark[dataset];
  const rows = values.map(([method, psnr, ssim, lpips], index) => {
    const row = document.createElement("tr");
    if (index === 0) row.className = "proposed";
    const head = document.createElement("th");
    head.scope = "row"; head.textContent = method; row.append(head);
    for (const value of [psnr, ssim, lpips]) {
      const cell = document.createElement("td");
      cell.textContent = value.toFixed(3); row.append(cell);
    }
    return row;
  });
  document.querySelector("#metric-rows").replaceChildren(...rows);
  const [ours, other] = values;
  const psnrGain = ours[1] - other[1];
  const lpipsDrop = (other[3] - ours[3]).toFixed(3);
  const detail = psnrGain < 0 ? "PSNR 低 " + (-psnrGain).toFixed(3) + " dB，LPIPS 仍低 " + lpipsDrop
    : "PSNR 提高 " + psnrGain.toFixed(3) + " dB，LPIPS 降低 " + lpipsDrop;
  document.querySelector("#metric-note").textContent =
    dataset + " 上，ZeroIDIR 相对 LightenDiff 的 " + detail + "。";
});

const bib = `@inproceedings{jiang2026zeroidir,
  title = {ZeroIDIR: Zero-Reference Illumination Degradation Image Restoration with Perturbed Consistency Diffusion Models},
  author = {Jiang, Hai and Liu, Zhen and Lei, Yinjie and Han, Songchen and Zeng, Bing and Liu, Shuaicheng},
  booktitle = {Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition},
  year = {2026},
  url = {https://arxiv.org/abs/2605.11435}
}`;
document.querySelector("#copy-bib").addEventListener("click", async event => {
  const button = event.currentTarget;
  try {
    if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
    await navigator.clipboard.writeText(bib);
    document.querySelector("#copy-status").textContent = "BibTeX 已复制";
    button.textContent = "已复制";
    window.setTimeout(() => {button.textContent = "复制 BibTeX";},1800);
  } catch {
    const area = document.createElement("textarea");
    area.value = bib;
    area.readOnly = true;
    area.setAttribute("aria-label","BibTeX 引用");
    button.closest(".footer-links").append(area);
    area.focus(); area.select();
    area.addEventListener("blur", () => area.remove(), {once:true});
    document.querySelector("#copy-status").textContent = "已选中 BibTeX，请复制";
  }
});


const pixelObservations = {
  back: "对这张逆光图，全局提亮让亮像素占比从 26.51% 升到 30.22%。作者输出的亮像素占比为 14.15%，说明两种处理得到的亮度分布明显不同。",
  low: "对这张低光图，全局 Gamma 把暗像素占比从 79.88% 降到 39.28%，作者输出进一步降到 12.57%。",
  over: "对这张过曝图，全局 Gamma 把亮像素占比从 24.81% 降到 20.21%，作者输出为 0.88%。该结果只描述图版样例。"
};
const pixelPicker = document.querySelector("#pixel-case");
function showPixelAudit() {
  const key = pixelPicker.value;
  const item = pixelCheck[key];
  const labels = ["输入", "全局 γ = " + item.gamma, "ZeroIDIR（作者）"];
  const rows = item.values.map((values, index) => {
    const row = document.createElement("tr");
    if (index === 2) row.className = "proposed";
    const head = document.createElement("th");
    head.scope = "row"; head.textContent = labels[index]; row.append(head);
    for (const [index, value] of values.entries()) {
      const cell = document.createElement("td");
      cell.textContent = index === 0 ? value.toFixed(3) : value.toFixed(2) + "%";
      row.append(cell);
    }
    return row;
  });
  document.querySelector("#pixel-rows").replaceChildren(...rows);
  document.querySelector("#pixel-observation").textContent = pixelObservations[key];
}
pixelPicker.addEventListener("change", showPixelAudit);
showPixelAudit();


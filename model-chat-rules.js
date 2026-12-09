/* Shared input requirements for the square. Numeric video limits come from 视频节点优化 PRD.
 * Unspecified limits stay unset; do not infer provider capabilities from model names.
 */
(() => {
  const modes = {
    文生视频: { description: "用文字描述主体、动作与镜头，生成视频", placeholder: "描述主体、动作、场景和镜头…" },
    全能参考: { description: "参考图片或视频中的人物、场景与动作", placeholder: "描述想生成的画面，可用 @ 指定参考素材…" },
    参考图: { description: "参考图片中的主体、场景或风格生成视频", placeholder: "描述参考图片中的主体如何运动…" },
    首尾帧: { description: "用图片控制视频的起始和结束画面", placeholder: "描述从首帧到尾帧的动作与镜头变化…" },
    编辑视频: { description: "修改已有视频，保留与源视频相同的时长", placeholder: "描述想修改的内容，以及需要保留的部分…" },
    延长视频: { description: "在已有视频之前或之后生成新增片段", placeholder: "描述新增片段中的动作、场景与镜头…" },
  };
  const fullModes = ["文生视频", "全能参考", "首尾帧", "编辑视频", "延长视频"];
  const sd2 = { modes: fullModes, imageMax: 9, videoMax: 3, videoMin: 4, videoMaxSeconds: 15, totalSeconds: 15 };
  const imageVideo = { modes: ["文生视频", "参考图", "首尾帧"], imageMax: 9, videoMax: 0 };
  const videoModels = {
    // Homepage sample preset; no additional provider capabilities are inferred.
    "Phai-M1": { modes: ["文生视频"] },
    "sd2.0": sd2, "sd 2.0 mini": sd2, "sd 2.0 fast": sd2,
    "sd 2.5": { modes: fullModes, imageMax: 30, videoMax: 10, videoMin: 2, videoMaxSeconds: 30, totalSeconds: 30 },
    "sd 1.5": imageVideo,
    "wan2.2（t2v i2v）": imageVideo,
    "可灵 o1": { ...sd2, modes: ["文生视频", "全能参考", "首尾帧"] },
    // Keep only existing capabilities that belong to the video-node PRD's mode set.
    // This model's numeric limits are absent from the PRDs; do not invent them.
    "sd 海外版": { modes: ["全能参考", "首尾帧", "编辑视频"], unconfigured: true },
  };
  const normalizeMode = value => ({ 智能编辑: "编辑视频", 关键帧: "首尾帧" }[String(value || "").replace(/模式$/, "")] || String(value || "").replace(/模式$/, ""));
  const seconds = item => {
    if (Number.isFinite(item.durationSeconds)) return item.durationSeconds;
    if (!item.duration || !/^\d+(?::\d+(?:\.\d+)?)?$/.test(item.duration)) return NaN;
    return String(item.duration).split(":").reduce((sum, part) => sum * 60 + Number(part), 0);
  };
  const getConfig = ({ type, model, mode }) => {
    if (type !== "video") {
      const types = type === "image" ? (model === "midjourney-t2i" ? [] : ["image"]) : ["image", "video", "audio", "document"];
      return { type, model, mode: "", modes: [], types, slots: [], requirement: types.length ? (type === "image" ? "可添加参考图片，描述希望生成或修改的内容。" : "可添加本次创作所需的图片、视频、音频或文档。") : "仅使用文字生成图片，请输入画面描述。", placeholder: type === "image" ? "描述你想生成或修改的图片…" : "输入创作要求，或针对本次素材提问…" };
    }
    const capability = videoModels[model] || { modes: ["文生视频"], unconfigured: true };
    const selected = normalizeMode(mode);
    const config = { ...capability, type, model, mode: selected, slots: [], types: capability.videoMax === 0 ? ["image"] : ["image", "video"] };
    config.placeholder = modes[selected]?.placeholder || "描述你想创作的内容…";
    if (!capability.modes.includes(selected)) {
      return { ...config, types: [], requirement: "请先选择当前模型支持的生成模式。" };
    }
    if (selected === "文生视频") {
      config.types = [];
      config.requirement = "仅使用文字生成视频，请输入主体、动作与镜头描述。";
    } else if (selected === "首尾帧") {
      config.types = ["image"];
      config.imageMax = 2;
      config.slots = [{ role: "first", label: "首帧", required: true, kind: "image" }, { role: "last", label: "尾帧", required: false, kind: "image" }];
      config.requirement = "首帧必填，尾帧选填，最多上传 2 张图片。";
    } else if (["编辑视频", "延长视频"].includes(selected)) {
      config.slots = [{ role: "source", label: "源视频", required: true, kind: "video" }];
      if (model === "sd 2.5" && selected === "编辑视频") config.videoMin = 4;
      config.requirement = "请上传 1 段源视频，可添加辅助参考素材。";
    } else {
      config.requirement = selected === "参考图" ? "请添加参考图片。" : "请添加本次生成的参考素材。";
    }
    if (!["首尾帧", "文生视频"].includes(selected)) {
      if (config.imageMax != null) config.requirement += `图片最多 ${config.imageMax} 张。`;
      if (config.videoMax) config.requirement += `视频最多 ${config.videoMax} 段，每段 ${config.videoMin}–${config.videoMaxSeconds} 秒，总时长不超过 ${config.totalSeconds} 秒（含源视频）。`;
    }
    if (selected === "延长视频") config.requirement += "仅生成新增片段，不含原视频。";
    config.ratioRole = model === "sd 2.5" ? (selected === "首尾帧" ? "first" : ["编辑视频", "延长视频"].includes(selected) ? "source" : null) : null;
    return config;
  };
  const validate = ({ config, attachments, prompt }) => {
    const errors = [];
    const add = text => { if (!errors.includes(text)) errors.push(text); };
    if (config.type === "video" && !config.modes.includes(config.mode)) return ["请选择当前模型支持的生成模式"];
    if (!prompt.trim() && !attachments.length) add("请输入创作内容或添加所需素材");
    const names = { image: "图片", video: "视频", audio: "音频", document: "文档", unknown: "不支持的文件" };
    const invalid = [...new Set(attachments.filter(item => !config.types.includes(item.kind)).map(item => names[item.kind] || names.unknown))];
    if (invalid.length) add(config.types.length ? `当前模式仅支持${config.types.map(type => names[type]).join("、")}，请移除${invalid.join("、")}后重试` : "当前模式仅使用文字，请移除素材后重试");
    if (!config.types.length && !prompt.trim()) add("请输入画面描述");
    if (attachments.some(item => item.status === "loading")) add("请等待素材读取完成后重试");
    if (attachments.some(item => item.status === "error")) add("素材读取失败，请移除后重新上传");
    for (const slot of config.slots) {
      const assigned = attachments.filter(item => item.role === slot.role && item.kind === slot.kind);
      if (slot.required && !assigned.length) add(`请上传 1 ${slot.kind === "image" ? "张" : "段"}${slot.label}${slot.kind === "image" ? "图片" : ""}`);
    }
    const images = attachments.filter(item => item.kind === "image");
    const videos = attachments.filter(item => item.kind === "video");
    if (config.imageMax != null && images.length > config.imageMax) add(`当前模式最多支持 ${config.imageMax} 张图片，请调整后重试`);
    if (config.mode === "首尾帧" && images.some(item => !["first", "last"].includes(item.role))) add("请通过首帧或尾帧上传位添加图片，并移除多余图片");
    if (config.videoMax > 0 && videos.length > config.videoMax) add(`当前模式最多支持 ${config.videoMax} 段视频（含源视频），请调整后重试`);
    if (config.videoMin != null && config.types.includes("video")) {
      const ready = videos.filter(item => !["loading", "error"].includes(item.status));
      if (ready.some(item => !Number.isFinite(seconds(item)))) add("请上传可读取时长的视频后重试");
      if (ready.some(item => seconds(item) < config.videoMin || seconds(item) > config.videoMaxSeconds)) add(`每段视频时长需为 ${config.videoMin}–${config.videoMaxSeconds} 秒，请调整后重试`);
      if (ready.reduce((sum, item) => sum + (seconds(item) || 0), 0) > config.totalSeconds) add(`所有视频总时长不能超过 ${config.totalSeconds} 秒（含源视频），请调整后重试`);
    }
    if (["全能参考", "参考图"].includes(config.mode) && !attachments.some(item => config.types.includes(item.kind))) add(config.mode === "参考图" ? "请添加参考图片" : "请添加参考素材");
    return errors;
  };
  const supportsMode = ({ type, model, mode }) => type !== "video" || getConfig({ type, model, mode }).modes.includes(normalizeMode(mode));
  // Mode changes discard unsupported material and assign roles in upload order.
  // Quotas/durations for ordinary references remain submission-time requirements.
  const transitionMaterials = (config, attachments) => {
    if (!supportsMode(config)) return attachments.map(item => ({ ...item }));
    let items = attachments.map((item, index) => ({ item, order: item.uploadOrder ?? index }))
      .sort((a, b) => a.order - b.order).map(({item}) => item).filter(item => config.types.includes(item.kind));
    if (config.mode === "首尾帧") return items.slice(0, 2).map((item, index) => ({ ...item, role: index ? "last" : "first" }));
    const source = config.slots.some(slot => slot.role === "source") ? items.find(item => item.kind === "video") : null;
    return items.map(item => ({ ...item, role: item === source ? "source" : "reference" }));
  };
  // Partition is for display/validation only; mode transitions run before it.
  const partition = (config, attachments) => {
    const active = [], parked = [];
    const validMode = config.type !== "video" || config.modes.includes(config.mode);
    for (const item of attachments) {
      let reason = !validMode ? "请选择模式" : !config.types.includes(item.kind) ? "当前模式不使用" : "";
      if (!reason && config.mode === "首尾帧" && !["first", "last"].includes(item.role)) reason = "当前未用作首尾帧";
      if (reason) parked.push({ ...item, parkedReason: reason });
      else active.push({ ...item, role: config.slots.some(slot => slot.role === item.role && slot.kind === item.kind) ? item.role : "reference" });
    }
    return { active, parked };
  };
  const references = (prompt, knownMaterials) => {
    const known = knownMaterials.filter(item => typeof item.label === "string" && item.label).sort((a, b) => b.label.length - a.label.length);
    const found = [];
    for (let offset = 0; offset < prompt.length; offset++) {
      if (prompt[offset] !== "@") continue;
      const item = known.find(item => prompt.startsWith(item.label, offset + 1));
      if (item) { found.push(item); offset += item.label.length; }
    }
    return found;
  };
  const prepareSubmission = ({ config, attachments, prompt, knownMaterials = attachments }) => {
    const { active, parked } = partition(config, attachments);
    const errors = validate({ config, attachments: active, prompt });
    if (config.type === "video" && !config.modes.includes(config.mode)) return { active, parked, errors };
    const inactive = references(prompt, knownMaterials).filter(item => !active.some(material => material.id === item.id));
    if (inactive.length) errors.push(config.types.length
      ? "提示词引用了未使用或已移除的素材，请修改 @引用"
      : "当前模式仅使用文字，请将 @素材 改为文字描述");
    return { active, parked, errors };
  };
  const api = { modes, getConfig, normalizeMode, seconds, validate, partition, references, prepareSubmission, supportsMode, transitionMaterials };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else window.ModelChatRules = api;
})();

// Only emit known event labels. Provider build logs can include arbitrary process output.
const events = [
  [/Build artifacts size exceeds the limit/i, '构建产物超出存储限额'],
  [/error in root\.redirects/i, '重定向配置校验失败'],
  [/failed to resolve import|cannot find (?:module|package)/i, '依赖或导入解析失败'],
  [/node functions build completed successfully/i, '云函数构建完成'],
  [/build(?:ing)? client environment|building static entrypoints/i, '站点构建已启动'],
  [/build error|build failed/i, '构建失败'],
];

export function summarizeBuildLog(raw) {
  const matched = events.filter(([pattern]) => pattern.test(raw)).map(([, label]) => label);
  return matched.length ? matched.join('，') : '未识别到已知构建事件，详见托管平台控制台';
}

import { defineConfig, type Plugin } from 'vite';

// The chapter has a single module entry, inline styles and no dynamic imports.
// Fail explicitly if a new dependency would leave a broken offline HTML file.
function offlineChapter(): Plugin {
  return {
    name: 'offline-chapter',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const html = bundle['index.html'];
        const entry = Object.values(bundle).find(file => file.type === 'chunk' && file.isEntry);
        if (!html || html.type !== 'asset' || typeof html.source !== 'string' ||
            !entry || entry.type !== 'chunk' || Object.keys(bundle).length !== 2 ||
            entry.imports.length || entry.dynamicImports.length) {
          this.error('单文件打包需要一个入口和内联素材。分离素材请用 npm run build:multi。');
        }
        const tag = /<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/;
        if (html.source.match(tag)?.[1] !== './' + entry.fileName)
          this.error('无法定位游戏入口。');
        html.source = html.source.replace(tag, () =>
          '<script type="module">' + entry.code.replace(/<\/script/gi, '<\\/script') + '</script>');
        delete bundle[entry.fileName];
      },
    },
  };
}

export default defineConfig(({ mode }) => {
  const multi = mode === 'multi';
  return {
    base: './',
    plugins: multi ? [] : [offlineChapter()],
    build: {
      target: 'es2020',
      assetsInlineLimit: multi ? 4096 : 100000000,
      chunkSizeWarningLimit: 50000,
    },
  };
});

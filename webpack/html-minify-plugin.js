function HtmlMinifyPlugin() {}

HtmlMinifyPlugin.prototype.apply = function apply(compiler) {
  const pluginName = 'HtmlMinifyPlugin';

  compiler.hooks.thisCompilation.tap(pluginName, compilation => {
    compilation.hooks.processAssets.tapPromise(
      {
        name: pluginName,
        stage: compiler.webpack.Compilation.PROCESS_ASSETS_STAGE_SUMMARIZE,
      },
      async () => {
        // html-minifier 5.8 is ESM-only and is not resolved by eslint-plugin-import.
        // eslint-disable-next-line import/no-unresolved
        const { minify } = await import('html-minifier');
        const htmlFiles = Object.keys(compilation.assets).filter(name => name.endsWith('.html'));

        await Promise.all(htmlFiles.map(async name => {
          const source = compilation.assets[name].source().toString();
          const minified = await minify(source, {
            collapseWhitespace: true,
            keepClosingSlash: true,
            removeComments: true,
            useShortDoctype: true,
          });
          compilation.updateAsset(name, new compiler.webpack.sources.RawSource(minified));
        }));
      },
    );
  });
};

module.exports = HtmlMinifyPlugin;

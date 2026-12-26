const { BundleAnalyzerPlugin } = require('webpack-bundle-analyzer');
const config = require('./config.prod');

config.plugins.push(new BundleAnalyzerPlugin({
  analyzerMode: process.env.ASF_UI_ANALYZE_SERVER === '1' ? 'server' : 'json',
  generateStatsFile: true,
  openAnalyzer: false,
  reportFilename: '../artifacts/bundle-report.json',
  statsFilename: '../artifacts/bundle-stats.json',
}));

module.exports = config;

import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    // 圧縮・ミニファイに Esbuild を使用 (Viteのデフォルト)
    minify: 'esbuild',
    // ソースマップを無効にして、元のソースコード構造を非公開にする
    sourcemap: false,
    // 出力先ディレクトリ
    outDir: 'dist',
    // 以前のビルド成果物を削除する
    emptyOutDir: true,
    rollupOptions: {
      input: {
        sidepanel: resolve(__dirname, 'sidepanel.html'),
        background: resolve(__dirname, 'background.js'),
        content: resolve(__dirname, 'content.js'),
      },
      output: {
        // manifest.jsonから直接読み込めるように、ハッシュ値無しのファイル名で出力する
        entryFileNames: '[name].js',
        chunkFileNames: '[name].js',
        assetFileNames: '[name].[ext]',
      },
    },
  },
  esbuild: {
    // リリース用ビルドから console.log や debugger 文を取り除く設定
    drop: ['console', 'debugger'],
    // 著作権コメント等のライセンスコメントも全て削除する
    legalComments: 'none',
  },
});

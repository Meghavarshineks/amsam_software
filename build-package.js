const packager = require('electron-packager');

console.log('Starting packaging process with electron-packager...');

packager({
  dir: '.',
  name: 'AmsamAgencyERP',
  platform: 'win32',
  arch: 'x64',
  out: 'dist',
  overwrite: true,
  icon: 'icon.ico',
  ignore: [
    /^\/dist/,
    /^\/frontend\/node_modules/,
    /^\/frontend\/src/,
    /^\/\.git/,
    /^\/\.github/,
    /^\/\.vscode/,
    /^\/electron-builder/
  ]
}).then(appPaths => {
  console.log('App packaged successfully to:', appPaths);
}).catch(err => {
  console.error('Packaging failed:', err);
  process.exit(1);
});

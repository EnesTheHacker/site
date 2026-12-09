// index.html'i content.json ve render.js'ten yeniden üretir: node build.js
const fs = require('fs');
const path = require('path');
const { renderSite } = require('./render.js');
const content = JSON.parse(fs.readFileSync(path.join(__dirname, 'content.json'), 'utf8'));
fs.writeFileSync(path.join(__dirname, 'index.html'), renderSite(content));
console.log('index.html üretildi');

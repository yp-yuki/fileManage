// main.jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import '@wangeditor/editor/dist/css/style.css'
import App from './App';

// 创建根节点
const root = ReactDOM.createRoot(document.getElementById('root'));

// 直接渲染，让 React 接管
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// 监听 LuckySheet 加载事件
window.addEventListener('luckysheet-loaded', () => {
  console.log('LuckySheet 加载完成，全局可用');
});
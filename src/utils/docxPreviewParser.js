// utils/docxPreviewParser.js
import { renderAsync } from 'docx-preview';

export class DocxPreviewParser {
    static async parseDocxToHtml(file, containerId = 'docx-preview') {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = (event) => {
                try {
                    const arrayBuffer = event.target.result;

                    // 创建容器
                    const container = document.createElement('div');
                    container.id = containerId;
                    container.style.cssText = `
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            padding: 20px;
          `;

                    // 渲染 docx
                    renderAsync(arrayBuffer, container, null, {
                        className: "docx",
                        inWrapper: true,
                        ignoreWidth: false,
                        ignoreHeight: false,
                        ignoreFonts: false,
                        breakPages: true,
                        experimental: true,
                        trimXmlDeclaration: true,
                        useBase64URL: true,
                        useMathMLPolyfill: true,
                        showChanges: false,
                        debug: false
                    }).then(() => {
                        const html = container.innerHTML;

                        // 增强样式
                        const enhancedHtml = this.enhanceDocxHtml(html);

                        resolve({
                            success: true,
                            html: enhancedHtml,
                            text: this.extractText(enhancedHtml),
                            metadata: {
                                fileName: file.name,
                                fileSize: file.size
                            }
                        });
                    }).catch(error => {
                        reject(error);
                    });

                } catch (error) {
                    reject(error);
                }
            };

            reader.onerror = reject;
            reader.readAsArrayBuffer(file);
        });
    }

    static enhanceDocxHtml(html) {
        // 添加自定义样式以保持更多格式
        return `
      <style>
        .docx-wrapper {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
        }
        .docx-wrapper span {
          font-size: inherit !important;
        }
        .docx-wrapper p {
          margin: 8px 0 !important;
        }
        .docx-wrapper table {
          border-collapse: collapse !important;
        }
        .docx-wrapper td, .docx-wrapper th {
          border: 1px solid #ddd !important;
          padding: 8px !important;
        }
      </style>
      <div class="docx-wrapper">
        ${html}
      </div>
    `;
    }

    static extractText(html) {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;
        return tempDiv.textContent || tempDiv.innerText || '';
    }
}
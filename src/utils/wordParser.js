// 在 utils/wordParser.js 中
import { renderAsync } from 'docx-preview';

export class WordParserService {
    static async parseWordFile(file) {
        return new Promise(async (resolve, reject) => {
            try {
                // 1. 读取文件
                const arrayBuffer = await this.readFileAsArrayBuffer(file);

                // 2. 使用 docx-preview 渲染以保留完整格式（包括颜色、背景色等）
                const container = document.createElement('div');
                container.style.cssText = 'font-family: Arial, sans-serif; line-height: 1.6;';

                await renderAsync(arrayBuffer, container, null, {
                    className: "docx-content",
                    inWrapper: true,
                    ignoreWidth: false,
                    ignoreHeight: false,
                    ignoreFonts: false,
                    breakPages: false,
                    experimental: true,
                    trimXmlDeclaration: true,
                    useBase64URL: true,
                    useMathMLPolyfill: true,
                    showChanges: false,
                    debug: false
                });

                // 获取渲染后的 HTML（包含所有样式）
                let html = container.innerHTML;

                console.log('=== docx-preview 渲染输出 ===');
                console.log('HTML 长度:', html.length);
                console.log('前 1000 字符:', html.substring(0, 1000));
                console.log('包含 style 属性:', html.includes('style='));
                console.log('包含 class 属性:', html.includes('class='));

                // 3. 清理 HTML，保留所有格式样式
                const cleanedHtml = this.cleanDocxPreviewHtml(html);

                console.log('=== 清理后的 HTML ===');
                console.log('HTML 长度:', cleanedHtml.length);
                console.log('包含 style 属性:', cleanedHtml.includes('style='));

                // 4. 提取纯文本
                const plainText = this.extractText(cleanedHtml);

                resolve({
                    success: true,
                    html: cleanedHtml,
                    text: plainText,
                    metadata: {
                        fileName: file.name,
                        fileSize: file.size,
                        wordCount: plainText.split(/\s+/).length,
                        hasImages: cleanedHtml.includes('<img'),
                        hasTables: cleanedHtml.includes('<table')
                    }
                });

            } catch (error) {
                console.error('Word 解析失败:', error);
                resolve({
                    success: false,
                    html: this.generateFallbackHtml(file, error),
                    text: `解析失败: ${error.message}`,
                    metadata: {
                        fileName: file.name,
                        fileSize: file.size,
                        error: error.message
                    }
                });
            }
        });
    }

    // 清理 docx-preview 生成的 HTML，保留所有格式
    static cleanDocxPreviewHtml(html) {
        if (!html) return '<p>内容为空</p>';

        // 1. 提取 <style> 标签内容
        const styleMatches = html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi);
        let cssText = '';
        if (styleMatches) {
            cssText = styleMatches.map(s => s.replace(/<\/?style[^>]*>/gi, '')).join('\n');
        }

        // 2. 提取 article 标签内的内容（这是实际的文档内容）
        let content = html;
        const articleMatch = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
        if (articleMatch) {
            content = articleMatch[1];
        }

        // 3. 将 CSS 类样式转换为内联样式
        if (cssText) {
            content = this.convertCssToInlineStyles(content, cssText);
        }

        // 4. 清理多余的空白
        console.log('清理空白前', content)
        content = content.trim();

        // 移除空段落（只包含空白字符的段落）
        const tempContainer = document.createElement('div');
        tempContainer.innerHTML = content;
        const paragraphs = tempContainer.querySelectorAll('p');
        let emptyCount = 0;
        paragraphs.forEach(p => {
            const textContent = p.textContent || '';
            if (textContent.trim() === '') {
                p.remove();
                emptyCount++;
            }
        });
        content = tempContainer.innerHTML;

        console.log('=== 清理了', emptyCount, '个空段落 ===');

        console.log('清理空白后', content)

        console.log('=== 最终清理后的 HTML（前 800 字符）===');
        console.log(content.substring(0, 800));
        console.log('=== 包含的标签 ===');
        console.log('包含 style 属性:', content.includes('style='));
        console.log('包含 <p>:', content.includes('<p'));
        console.log('包含 <strong>:', content.includes('<strong>'));
        console.log('包含 <em>:', content.includes('<em>'));
        console.log('包含 <u>:', content.includes('<u>'));

        // 检查是否有排版相关的样式
        const hasMargin = content.includes('margin');
        const hasPadding = content.includes('padding');
        const hasTextIndent = content.includes('text-indent');
        const hasTextAlign = content.includes('text-align');
        console.log('=== 排版样式 ===');
        console.log('包含 margin:', hasMargin);
        console.log('包含 padding:', hasPadding);
        console.log('包含 text-indent:', hasTextIndent);
        console.log('包含 text-align:', hasTextAlign);

        return content;
    }

    // 将 CSS 类样式转换为内联样式
    static convertCssToInlineStyles(html, cssText) {
        // 创建临时容器
        const container = document.createElement('div');
        container.innerHTML = html;

        // 解析 CSS 规则
        const cssRules = this.parseCssRules(cssText);

        console.log('=== 解析的 CSS 规则数量 ===', cssRules.length);

        // 诊断：查找包含 text-indent 的规则
        const textIndentRules = cssRules.filter(rule => rule.styles.includes('text-indent'));
        console.log('=== 包含 text-indent 的规则数量 ===', textIndentRules.length);
        if (textIndentRules.length > 0) {
            console.log('=== text-indent 规则示例 ===');
            textIndentRules.slice(0, 3).forEach(rule => {
                console.log('选择器:', rule.selector);
                console.log('样式:', rule.styles);
            });
        }

        // 诊断：查找包含 margin 或 padding 的规则
        const spacingRules = cssRules.filter(rule =>
            rule.styles.includes('margin') || rule.styles.includes('padding')
        );
        console.log('=== 包含 margin/padding 的规则数量 ===', spacingRules.length);
        if (spacingRules.length > 0) {
            console.log('=== spacing 规则示例 ===');
            spacingRules.slice(0, 3).forEach(rule => {
                console.log('选择器:', rule.selector);
                console.log('样式:', rule.styles);
            });
        }

        // 对每个 CSS 规则，找到匹配的元素并应用样式
        cssRules.forEach(rule => {
            try {
                const elements = container.querySelectorAll(rule.selector);
                elements.forEach(element => {
                    const existingStyle = element.getAttribute('style') || '';

                    // 解析现有样式为对象
                    const existingStyleMap = this.parseStyleString(existingStyle);

                    // 解析CSS规则样式为对象
                    const ruleStyleMap = this.parseStyleString(rule.styles);

                    // 合并样式：现有内联样式优先级更高（不被CSS规则覆盖）
                    const mergedStyleMap = { ...ruleStyleMap, ...existingStyleMap };

                    // 转换回样式字符串
                    const mergedStyle = this.styleMapToString(mergedStyleMap);

                    element.setAttribute('style', mergedStyle);
                });
            } catch (e) {
                // 忽略无效的选择器
                console.warn('无效的 CSS 选择器:', rule.selector, e);
            }
        });

        console.log('=== CSS 应用后的示例元素样式 ===');
        const sampleP = container.querySelector('p');
        if (sampleP) {
            console.log('第一个 <p> 的样式:', sampleP.getAttribute('style'));
        }
        const sampleSpan = container.querySelector('span');
        if (sampleSpan) {
            console.log('第一个 <span> 的样式:', sampleSpan.getAttribute('style'));
        }

        // 转换样式为 HTML 标签（wangeditor 更好地支持标签而不是内联样式）
        this.convertStylesToTags(container);

        // 为段落添加合理的间距
        const allParagraphs = container.querySelectorAll('p');
        allParagraphs.forEach((p, index) => {
            const style = p.getAttribute('style') || '';
            const styleMap = this.parseStyleString(style);
            const isFirstParagraph = (index === 0);  // 第一段不缩进
            const updatedStyleMap = this.addParagraphSpacing(styleMap, isFirstParagraph);
            const updatedStyle = this.styleMapToString(updatedStyleMap);
            p.setAttribute('style', updatedStyle);
        });

        console.log('=== 段落处理完成 ===');
        console.log('总段落数:', allParagraphs.length);
        if (allParagraphs.length > 0) {
            console.log('第一段样式:', allParagraphs[0].getAttribute('style'));
            if (allParagraphs.length > 1) {
                console.log('第二段样式:', allParagraphs[1].getAttribute('style'));
            }
        }

        // 移除 class 属性（因为样式已经转为内联）
        const allElements = container.querySelectorAll('*');
        allElements.forEach(element => {
            element.removeAttribute('class');
        });

        return container.innerHTML;
    }

    // 解析样式字符串为对象
    static parseStyleString(styleString) {
        const styleMap = {};
        if (!styleString) return styleMap;

        const styles = styleString.split(';').map(s => s.trim()).filter(s => s);
        styles.forEach(style => {
            const colonIndex = style.indexOf(':');
            if (colonIndex > 0) {
                const key = style.substring(0, colonIndex).trim();
                const value = style.substring(colonIndex + 1).trim();
                if (key && value) {
                    styleMap[key] = value;
                }
            }
        });

        return styleMap;
    }

    // 将样式对象转换为字符串
    static styleMapToString(styleMap) {
        // 调整过大的 margin 和 padding 值，避免过多空白
        const adjustedStyleMap = { ...styleMap };

        // 调整 margin 相关属性
        ['margin', 'margin-top', 'margin-bottom', 'margin-left', 'margin-right'].forEach(prop => {
            if (adjustedStyleMap[prop]) {
                adjustedStyleMap[prop] = this.adjustSpacingValue(adjustedStyleMap[prop]);
            }
        });

        // 调整 padding 相关属性
        ['padding', 'padding-top', 'padding-bottom', 'padding-left', 'padding-right'].forEach(prop => {
            if (adjustedStyleMap[prop]) {
                adjustedStyleMap[prop] = this.adjustSpacingValue(adjustedStyleMap[prop]);
            }
        });

        // 移除可能导致过多空白的属性
        delete adjustedStyleMap['min-height'];

        return Object.entries(adjustedStyleMap)
            .map(([key, value]) => `${key}: ${value}`)
            .join('; ') + ';';
    }

    // 调整间距值，避免过大
    static adjustSpacingValue(value) {
        // 如果值包含 pt 单位，转换为更合理的值
        const ptMatch = value.match(/^([\d.]+)pt$/);
        if (ptMatch) {
            const ptValue = parseFloat(ptMatch[1]);
            // 0pt 保持为 0
            if (ptValue === 0) return '0';
            // 只缩小过大的值（>30pt），正常值保持不变
            if (ptValue > 30) {
                const adjustedValue = ptValue * 0.6;
                return `${adjustedValue}pt`;
            }
            // 正常范围的值保持不变
            return value;
        }
        return value;
    }

    // 为段落添加合理的间距和缩进
    static addParagraphSpacing(styleMap, isFirstParagraph = false) {
        // 确保段落有底部间距
        if (!styleMap['margin-bottom'] || styleMap['margin-bottom'] === '0') {
            styleMap['margin-bottom'] = '10pt';
        }

        // 为非第一段落添加首行缩进（2个字符，约21pt）
        if (!isFirstParagraph && !styleMap['text-indent']) {
            styleMap['text-indent'] = '2em';  // 2个字符的缩进
        }

        return styleMap;
    }

    // 将内联样式转换为 HTML 标签（wangeditor 更好地支持标签）
    static convertStylesToTags(container) {
        const allElements = container.querySelectorAll('*');

        console.log('=== 开始转换样式为标签 ===');
        let convertedCount = { strong: 0, em: 0, u: 0 };

        allElements.forEach(element => {
            const style = element.getAttribute('style');
            if (!style) return;

            let needsStrong = false;
            let needsEm = false;
            let needsU = false;
            let remainingStyles = [];

            // 解析样式属性
            const styleProps = style.split(';').map(s => s.trim()).filter(s => s);

            styleProps.forEach(prop => {
                const [key, value] = prop.split(':').map(s => s.trim());

                if (key === 'font-weight' && (value === 'bold' || value === '700' || parseInt(value) >= 600)) {
                    needsStrong = true;
                } else if (key === 'font-style' && (value === 'italic' || value === 'oblique')) {
                    needsEm = true;
                } else if (key === 'text-decoration' && value.includes('underline')) {
                    needsU = true;
                } else if (key === 'text-decoration-line' && value.includes('underline')) {
                    needsU = true;
                } else {
                    // 保留其他样式（如颜色、背景色、排版等）
                    remainingStyles.push(prop);
                }
            });

            // 如果需要转换为标签
            if (needsStrong || needsEm || needsU) {
                let content = element.innerHTML;

                // 按顺序包装：strong -> em -> u
                if (needsU) {
                    content = `<u>${content}</u>`;
                    convertedCount.u++;
                }
                if (needsEm) {
                    content = `<em>${content}</em>`;
                    convertedCount.em++;
                }
                if (needsStrong) {
                    content = `<strong>${content}</strong>`;
                    convertedCount.strong++;
                }

                element.innerHTML = content;

                // 更新样式属性，只保留未转换的样式
                if (remainingStyles.length > 0) {
                    element.setAttribute('style', remainingStyles.join('; '));
                } else {
                    element.removeAttribute('style');
                }
            }
        });

        console.log('=== 转换完成 ===', convertedCount);
    }

    // 解析 CSS 文本为规则数组
    static parseCssRules(cssText) {
        const rules = [];

        // 移除注释
        cssText = cssText.replace(/\/\*[\s\S]*?\*\//g, '');

        // 匹配 CSS 规则：selector { properties }
        const ruleRegex = /([^{]+)\{([^}]+)\}/g;
        let match;

        while ((match = ruleRegex.exec(cssText)) !== null) {
            let selector = match[1].trim();
            const properties = match[2].trim();

            // 跳过 @规则（如 @media, @keyframes 等）
            if (selector.startsWith('@')) continue;

            // 简化选择器：移除 .docx-content 前缀
            // 例如：".docx-content p" -> "p"
            //      ".docx-content > p" -> "p"
            //      ".docx-content .class" -> ".class"
            //      ".docx-content" -> "*"
            selector = selector.replace(/\.docx-content\s+/g, '');  // .docx-content p -> p
            selector = selector.replace(/\.docx-content\s*>\s*/g, '');  // .docx-content > p -> p
            selector = selector.replace(/^\.docx-content$/g, '*');  // .docx-content -> *
            selector = selector.replace(/^\.docx-content\./g, '.');  // .docx-content.class -> .class

            // 分割多个选择器（用逗号分隔）
            const selectors = selector.split(',').map(s => s.trim());

            selectors.forEach(sel => {
                if (sel && sel !== '') {
                    rules.push({
                        selector: sel,
                        styles: properties
                    });
                }
            });
        }

        return rules;
    }

    static extractText(html) {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;
        return tempDiv.textContent || tempDiv.innerText || '';
    }

    static readFileAsArrayBuffer(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = reject;
            reader.readAsArrayBuffer(file);
        });
    }

    static generateFallbackHtml(file, error) {
        return `
      <div style="max-width: 800px; margin: 0 auto; padding: 30px; font-family: -apple-system, sans-serif;">
        <div style="background: #fff2f0; border: 1px solid #ffccc7; border-radius: 8px; padding: 24px; margin-bottom: 20px;">
          <h2 style="color: #cf1322; margin-top: 0;">📄 ${file.name}</h2>
          <p><strong>状态：</strong> <span style="color: #d46b08;">需要手动处理</span></p>
          <p><strong>原因：</strong> ${error.message || '文档格式复杂或包含特殊内容'}</p>
          <p><strong>建议操作：</strong></p>
          <ol style="margin: 10px 0;">
            <li>在 Microsoft Word 中打开此文档</li>
            <li>点击"文件" → "另存为"</li>
            <li>选择"网页 (.html)" 或 "纯文本 (.txt)" 格式</li>
            <li>重新上传转换后的文件</li>
          </ol>
        </div>
        
        <div style="background: #f6ffed; border: 1px solid #b7eb8f; border-radius: 8px; padding: 20px;">
          <h3 style="color: #389e0d;">📝 直接编辑内容</h3>
          <p>您也可以在此直接编辑新内容：</p>
          <textarea 
            id="directEdit" 
            style="width: 100%; height: 200px; padding: 12px; border: 1px solid #d9d9d9; border-radius: 4px; font-family: monospace;"
            placeholder="在此输入文档内容..."
          ></textarea>
          <button 
            onclick="document.getElementById('directEdit').value = ''"
            style="margin-top: 10px; padding: 8px 16px; background: #1890ff; color: white; border: none; border-radius: 4px; cursor: pointer;">
            清空内容
          </button>
        </div>
      </div>
    `;
    }
}
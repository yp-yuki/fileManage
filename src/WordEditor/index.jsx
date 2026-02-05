// WordEditor.jsx - 完整版本
import React, { useState, useEffect, useRef } from 'react';
import { 
  Card, 
  Button, 
  Space, 
  Typography, 
  Divider, 
  Alert, 
  message,
  Spin,
  Input,
  Modal,
  Tooltip,
  Select,
  Tag
} from 'antd';
import { 
  SaveOutlined, 
  DownloadOutlined,
  ReloadOutlined,
  FileWordOutlined,
  ArrowLeftOutlined,
  FullscreenOutlined,
  UndoOutlined,
  RedoOutlined,
  PlusOutlined,
  FileTextOutlined,
  EditOutlined
} from '@ant-design/icons';
import { Editor, Toolbar } from '@wangeditor/editor-for-react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useDocumentData } from '@/context/DocumentDataContext';
import { saveAs } from 'file-saver';
import htmlToDocx from 'html-to-docx';


const { Title, Text } = Typography;
const { Option } = Select;
const { TextArea } = Input;

const WordEditor = () => {
  const [editor, setEditor] = useState(null);
  const [html, setHtml] = useState('<p>请开始编辑您的文档...</p>');
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState('新文档.docx');
  const [saveModalVisible, setSaveModalVisible] = useState(false);
  const [saveAsModalVisible, setSaveAsModalVisible] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [fullscreen, setFullscreen] = useState(false);
  
  const navigate = useNavigate();
  const { fileId } = useParams();
  const location = useLocation();
  const { wordFiles, addWordFile, updateWordFile, getFileById, setActiveFileById } = useDocumentData();
  
  const editorContainerRef = useRef(null);

  // 初始化编辑器
  useEffect(() => {
    if (fileId) {
      // 加载已有文件
      loadFile(fileId);
    } else {
      // 检查URL参数
      const params = new URLSearchParams(location.search);
      const loadFileId = params.get('fileId');
      if (loadFileId) {
        loadFile(loadFileId);
      } else {
        // 新建文档
        setFileName('新文档.docx');
        setHtml('<h1>新文档</h1><p>开始编辑您的文档...</p>');
      }
    }
  }, [fileId, location.search]);

  // 加载文件
  const loadFile = (fileId) => {
    setLoading(true);

    const file = getFileById(fileId);
    if (file) {
      let htmlContent = file.htmlContent || file.content || '<p>文档内容为空</p>';

      // 移除任何残留的 <style> 标签（现在使用内联样式）
      htmlContent = htmlContent.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');

      setHtml(htmlContent);
      setFileName(file.name);
      setActiveFileById(fileId);
      message.success(`已加载: ${file.name}`);
    } else {
      message.error('文件不存在');
      navigate('/');
    }

    setLoading(false);
  };

  // 保存文档
  const handleSave = () => {
    if (!html.trim()) {
      message.warning('文档内容为空');
      return;
    }

    if (fileId) {
      // 更新已有文件
      updateWordFile(fileId, html, html);
      message.success('文档已保存');
    } else {
      // 新文件，弹出保存对话框
      setSaveModalVisible(true);
    }
  };

  // 确认保存新文件
  const handleConfirmSave = () => {
    if (!fileName.trim()) {
      message.warning('请输入文件名');
      return;
    }

    const newFile = addWordFile({
      name: fileName.endsWith('.docx') ? fileName : `${fileName}.docx`,
      content: html,
      htmlContent: html
    });

    message.success('文档已保存');
    setSaveModalVisible(false);
    // 重定向到编辑页面
    navigate(`/wordEditor/${newFile.id}`);
  };

  // 另存为
  const handleSaveAs = () => {
    setNewFileName(fileName.replace('.docx', '') + '_副本');
    setSaveAsModalVisible(true);
  };

  // 确认另存为
  const handleConfirmSaveAs = () => {
    if (!newFileName.trim()) {
      message.warning('请输入文件名');
      return;
    }

    const newFile = addWordFile({
      name: newFileName.endsWith('.docx') ? newFileName : `${newFileName}.docx`,
      content: html,
      htmlContent: html
    });

    message.success('已另存为新文件');
    setSaveAsModalVisible(false);
    // 重定向到新文件
    navigate(`/wordEditor/${newFile.id}`);
  };

  // 导出为Word文档
  const handleExport = async () => {
    try {
      setLoading(true);
      
      // 使用 html-to-docx 将 HTML 转换为 Word 文档
      const docxBlob = await htmlToDocx(html, null, {
        title: fileName.replace('.docx', ''),
        subject: '在线文档编辑导出',
        creator: '在线文档编辑器',
        description: '使用在线Word编辑器生成',
        keywords: ['在线编辑', '文档'],
        margins: {
          top: 1440,     // 2.54cm
          right: 1440,
          bottom: 1440,
          left: 1440,
          header: 720,   // 1.27cm
          footer: 720
        }
      });
      
      // 使用 file-saver 下载
      saveAs(docxBlob, fileName);
      message.success('导出成功');
      
    } catch (error) {
      console.error('导出失败:', error);
      message.error('导出失败: ' + error.message);
      
      // 如果导出失败，提供纯文本下载作为备选
      const textContent = extractTextFromHtml(html);
      const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
      saveAs(blob, fileName.replace('.docx', '.txt'));
      message.info('已导出为文本文件');
      
    } finally {
      setLoading(false);
    }
  };

  // 导出为HTML
  const handleExportHtml = () => {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    saveAs(blob, fileName.replace('.docx', '.html'));
    message.success('HTML导出成功');
  };

  // 提取HTML中的纯文本
  const extractTextFromHtml = (html) => {
    const div = document.createElement('div');
    div.innerHTML = html;
    return div.textContent || div.innerText || '';
  };

  // 创建新文档
  const handleNewDocument = () => {
    navigate('/wordEditor');
  };

  // 切换文件
  const handleFileChange = (selectedFileId) => {
    if (selectedFileId === 'new') {
      handleNewDocument();
    } else {
      navigate(`/wordEditor/${selectedFileId}`);
    }
  };

  // 切换全屏
  const toggleFullscreen = () => {
    setFullscreen(!fullscreen);
  };

  // 编辑器工具栏配置
  const toolbarConfig = {
    excludeKeys: [
      'group-video',
      'fullScreen'
    ]
  };

  // 编辑器配置
  const editorConfig = {
    placeholder: '请输入内容...',
    autoFocus: false,
    readOnly: false,
    // 保留粘贴内容的样式
    pasteFilterStyle: false,
    // 保留粘贴内容的HTML标签
    pasteIgnoreImg: false,
    MENU_CONF: {
      uploadImage: {
        server: '/api/upload',
        fieldName: 'file',
        maxFileSize: 10 * 1024 * 1024, // 10M
        allowedFileTypes: ['image/*'],
        customInsert(res, insertFn) {
          insertFn(res.data.url, res.data.alt, res.data.href);
        },
      },
      // 字体颜色配置
      color: {
        colors: ['#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff']
      },
      // 背景色配置
      bgColor: {
        colors: ['#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff']
      }
    },
  };

  // 及时销毁 editor
  useEffect(() => {
    return () => {
      if (editor == null) return;
      editor.destroy();
      setEditor(null);
    };
  }, [editor]);

  // 计算编辑器高度
  const getEditorHeight = () => {
    if (fullscreen) return 'calc(100vh - 60px)';
    return 'calc(100vh - 280px)';
  };

  return (
    <div style={{ 
      padding: fullscreen ? '0' : '24px', 
      height: fullscreen ? '100vh' : '100%',
      backgroundColor: fullscreen ? '#fff' : 'transparent'
    }}>
      {/* 标题栏 */}
      <Card
        title={
          <Space>
            <FileWordOutlined style={{ fontSize: '24px', color: '#2b579a' }} />
            <Title level={3} style={{ margin: 0 }}>Word 在线编辑器</Title>
            {loading && <Spin size="small" style={{ marginLeft: 10 }} />}
          </Space>
        }
        extra={
          <Space>
            <Tooltip title="返回文件管理">
              <Button 
                icon={<ArrowLeftOutlined />}
                onClick={() => navigate('/')}
                disabled={loading}
              >
                返回
              </Button>
            </Tooltip>

            <Select
              placeholder="选择文档"
              value={fileId || 'new'}
              onChange={handleFileChange}
              style={{ width: 200 }}
              loading={loading}
            >
              <Option value="new">
                <Space>
                  <PlusOutlined />
                  <span>新建文档</span>
                </Space>
              </Option>
              {wordFiles.map(file => (
                <Option key={file.id} value={file.id}>
                  <Space>
                    <FileTextOutlined />
                    <span>{file.name}</span>
                    {file.updatedAt && (
                      <Text type="secondary" style={{ fontSize: '12px' }}>
                        {new Date(file.updatedAt).toLocaleDateString()}
                      </Text>
                    )}
                  </Space>
                </Option>
              ))}
            </Select>

            <Button 
              icon={<PlusOutlined />}
              onClick={handleNewDocument}
              disabled={loading}
            >
              新建
            </Button>

            <Tooltip title="全屏">
              <Button 
                icon={<FullscreenOutlined />}
                onClick={toggleFullscreen}
                disabled={loading}
              />
            </Tooltip>

            <Button 
              icon={<ReloadOutlined />} 
              onClick={() => window.location.reload()}
              disabled={loading}
            >
              刷新
            </Button>

            <Button 
              type="primary" 
              icon={<SaveOutlined />} 
              onClick={handleSave}
              loading={loading}
            >
              保存
            </Button>

            <Button 
              icon={<DownloadOutlined />} 
              onClick={handleExport}
              loading={loading}
            >
              导出
            </Button>
          </Space>
        }
        style={{ 
          marginBottom: '16px',
          display: fullscreen ? 'none' : 'block'
        }}
      >
        <div style={{ marginBottom: '16px' }}>
          <Space direction="vertical" style={{ width: '100%' }}>
            <Text type="secondary">
              当前文档: <Text strong>{fileName}</Text>
              {fileId && (
                <Tag color="blue" style={{ marginLeft: '8px' }}>
                  已保存
                </Tag>
              )}
            </Text>

            <Alert
              message="使用提示"
              description="支持富文本编辑、图片上传、表格插入等功能。支持导出为Word文档。"
              type="info"
              showIcon
            />
          </Space>
        </div>
      </Card>

      <Divider style={{ display: fullscreen ? 'none' : 'block' }} />

      {/* 编辑器区域 */}
      <div 
        ref={editorContainerRef}
        style={{ 
          height: getEditorHeight(),
          overflow: 'hidden',
          position: 'relative',
          border: fullscreen ? 'none' : '1px solid #d9d9d9',
          borderRadius: '4px',
          backgroundColor: '#fff'
        }}
      >
        <Toolbar
          editor={editor}
          defaultConfig={toolbarConfig}
          mode="default"
          style={{ borderBottom: '1px solid #ccc' }}
        />
        <Editor
          defaultConfig={editorConfig}
          value={html}
          onCreated={setEditor}
          onChange={(editor) => setHtml(editor.getHtml())}
          mode="default"
          style={{ height: 'calc(100% - 40px)', overflowY: 'auto' }}
        />
      </div>

      {/* 底部操作栏 */}
      {!fullscreen && (
        <div style={{ 
          marginTop: '16px',
          padding: '12px',
          backgroundColor: '#f6ffed',
          border: '1px solid #b7eb8f',
          borderRadius: '4px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <Space>
            <Button size="small" onClick={handleSaveAs}>
              另存为
            </Button>
            <Button size="small" onClick={handleExportHtml}>
              导出HTML
            </Button>
          </Space>
          <Text type="secondary">
            <strong>提示：</strong> 
            字数：{extractTextFromHtml(html).length} 字符
          </Text>
        </div>
      )}

      {/* 保存新文件模态框 */}
      <Modal
        title="保存文档"
        open={saveModalVisible}
        onCancel={() => setSaveModalVisible(false)}
        onOk={handleConfirmSave}
        okText="保存"
        cancelText="取消"
        confirmLoading={loading}
      >
        <div style={{ padding: '16px 0' }}>
          <Space direction="vertical" style={{ width: '100%' }}>
            <div>
              <Text strong>文档名称</Text>
              <Input
                placeholder="请输入文档名称"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                onPressEnter={handleConfirmSave}
              />
            </div>
            <Text type="secondary">
              建议以 .docx 结尾
            </Text>
          </Space>
        </div>
      </Modal>

      {/* 另存为模态框 */}
      <Modal
        title="另存为"
        open={saveAsModalVisible}
        onCancel={() => setSaveAsModalVisible(false)}
        onOk={handleConfirmSaveAs}
        okText="保存"
        cancelText="取消"
      >
        <div style={{ padding: '16px 0' }}>
          <Input
            placeholder="请输入新文档名称"
            value={newFileName}
            onChange={(e) => setNewFileName(e.target.value)}
            onPressEnter={handleConfirmSaveAs}
            suffix=".docx"
          />
        </div>
      </Modal>
    </div>
  );
};

export default WordEditor;
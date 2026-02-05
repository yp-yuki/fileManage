// FileManage.jsx - 添加Word文件支持
import React, { useState } from 'react';
import { 
  Upload, 
  Button, 
  Table, 
  Modal, 
  message, 
  Card, 
  Space,
  Typography,
  Divider,
  Tag
} from 'antd';
import { 
  UploadOutlined, 
  EyeOutlined,
  DeleteOutlined,
  DownloadOutlined,
  FileExcelOutlined,
  FileWordOutlined,
  FileTextOutlined,
  EditOutlined
} from '@ant-design/icons';
import { useDocumentData } from '@/context/DocumentDataContext';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import LuckyExcel from 'luckyexcel';
import { WordParserService } from '@/utils/wordParser';

const { Title, Text } = Typography;

const FileManage = () => {
  const [fileList, setFileList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  
  const navigate = useNavigate();
  const { 
    excelFiles, 
    wordFiles, 
    addExcelFile, 
    addWordFile,
    deleteFileById 
  } = useDocumentData();

  // 合并所有文件
  const allFiles = [...excelFiles, ...wordFiles];

  // 获取文件类型图标
  const getFileIcon = (fileName, fileType) => {
    if (fileType === 'excel') {
      return <FileExcelOutlined style={{ color: '#217346', fontSize: '20px' }} />;
    } else if (fileType === 'word') {
      return <FileWordOutlined style={{ color: '#2b579a', fontSize: '20px' }} />;
    }
    return <FileTextOutlined style={{ color: '#555', fontSize: '20px' }} />;
  };

  // 获取文件类型标签
  const getFileTypeTag = (fileType) => {
    if (fileType === 'excel') {
      return <Tag color="green">Excel</Tag>;
    } else if (fileType === 'word') {
      return <Tag color="blue">Word</Tag>;
    }
    return <Tag>其他</Tag>;
  };

  // 处理Excel文件上传
  const handleExcelUpload = async (file) => {
    return new Promise((resolve, reject) => {
      LuckyExcel.transformExcelToLucky(file, (exportJson) => {
        if (exportJson.sheets == null || exportJson.sheets.length === 0) {
          reject(new Error('转换失败：无法读取工作表数据'));
          return;
        }

        // 读取原始Excel数据用于预览
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const workbook = XLSX.read(e.target.result, { type: 'binary' });
            
            const newFile = addExcelFile({
              name: file.name,
              size: file.size,
              luckySheetData: exportJson.sheets,
              rawData: workbook
            });

            message.success(`${file.name} 上传成功`);
            resolve(newFile);
          } catch (error) {
            reject(error);
          }
        };
        reader.onerror = reject;
        reader.readAsBinaryString(file);
      });
    });
  };

  // 处理Word文件上传 - 使用 mammoth 完整保留格式
const handleWordUpload = async (file) => {
  return new Promise(async (resolve, reject) => {
    try {
      setLoading(true);

      // 使用 WordParserService 解析，完整保留所有格式
      const result = await WordParserService.parseWordFile(file);

      const newFile = addWordFile({
        name: file.name,
        size: file.size,
        content: result.text,
        htmlContent: result.html,
        uploadedAt: new Date().toISOString(),
        metadata: result.metadata
      });

      if (result.success) {
        message.success(`${file.name} 上传成功，格式已完整保留（粗体、斜体、颜色、下划线、背景色等）`);
      } else {
        message.warning(`${file.name} 已上传，但部分内容可能无法显示`);
      }

      resolve(newFile);

    } catch (error) {
      console.error('文件处理失败:', error);
      message.error(`上传失败: ${error.message}`);
      reject(error);
    } finally {
      setLoading(false);
    }
  });
};

  // 统一上传处理
  const beforeUpload = async (file) => {
    const allowedTypes = ['.xls', '.xlsx', '.csv', '.docx', '.doc', '.txt', '.html', '.htm'];
    const extension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    
    if (!allowedTypes.includes(extension)) {
      message.error(`不支持的文件格式: ${extension}`);
      return Upload.LIST_IMPROVE;
    }
    
    setLoading(true);
    
    try {
      if (['.xlsx', '.xls', '.csv'].includes(extension)) {
        await handleExcelUpload(file);
      } else {
        await handleWordUpload(file);
      }
    } catch (error) {
      console.error('文件处理失败:', error);
      message.error('文件处理失败: ' + error.message);
    } finally {
      setLoading(false);
    }
    
    return false;
  };

  // 预览文件
  const handlePreview = (file) => {
    setSelectedFile(file);
    
    if (file.type === 'excel' && file.rawData && file.rawData.SheetNames) {
      // Excel预览
      const firstSheet = file.rawData.Sheets[file.rawData.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
      setPreviewData({
        type: 'excel',
        data: data,
        title: file.name
      });
    } else if (file.type === 'word') {
      // Word预览（显示纯文本内容）
      const content = file.content || '无内容';
      setPreviewData({
        type: 'text',
        content: content.length > 1000 ? content.substring(0, 1000) + '...' : content,
        title: file.name
      });
    }
    
    setPreviewVisible(true);
  };

  // 打开编辑器
  const handleOpenEditor = (file) => {
    if (file.type === 'excel') {
      navigate('/excelEditor');
    } else if (file.type === 'word') {
      navigate(`/wordEditor/${file.id}`);
    }
  };

  // 下载文件
  const handleDownload = async (file) => {
    try {
      if (file.type === 'excel') {
        // Excel下载
        const workbook = file.rawData;
        XLSX.writeFile(workbook, file.name);
      } else if (file.type === 'word') {
        // Word下载（导出为文本文件）
        const content = file.content || '';
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name.replace(/\.(docx|doc)$/i, '.txt');
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
      message.success('下载成功');
    } catch (error) {
      message.error('下载失败: ' + error.message);
    }
  };

  // 删除文件
  const handleDelete = (file) => {
    Modal.confirm({
      title: '确认删除',
      content: `确定要删除文件 "${file.name}" 吗？`,
      onOk: () => {
        deleteFileById(file.id);
        message.success('删除成功');
      }
    });
  };

  // 文件列表列定义
  const columns = [
    {
      title: '文件名称',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => (
        <Space>
          {getFileIcon(text, record.type)}
          <div>
            <div>{text}</div>
            {getFileTypeTag(record.type)}
          </div>
        </Space>
      ),
    },
    {
      title: '大小',
      dataIndex: 'size',
      key: 'size',
      render: (size) => size ? `${(size / 1024).toFixed(1)} KB` : '未知',
    },
    {
      title: '类型',
      key: 'type',
      render: (_, record) => {
        if (record.type === 'excel') return 'Excel表格';
        if (record.type === 'word') return 'Word文档';
        return '其他';
      },
    },
    {
      title: '上传时间',
      dataIndex: 'uploadedAt',
      key: 'uploadedAt',
      render: (date) => new Date(date).toLocaleString(),
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          <Button
            type="text"
            icon={<EyeOutlined />}
            onClick={() => handlePreview(record)}
            title="预览"
          />
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => handleOpenEditor(record)}
            title="编辑"
            style={{ color: '#1890ff' }}
          />
          <Button
            type="text"
            icon={<DownloadOutlined />}
            onClick={() => handleDownload(record)}
            title="下载"
          />
          <Button
            type="text"
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDelete(record)}
            title="删除"
          />
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: '24px' }}>
      <Title level={2}>文档管理系统</Title>
      <Text type="secondary">支持 Excel 和 Word 文件的在线编辑</Text>
      
      <Divider />
      
      <Card 
        title="文件列表"
        style={{ marginBottom: '24px' }}
        extra={
          <Upload
            accept=".xls,.xlsx,.csv,.docx,.doc,.txt,.html,.htm"
            beforeUpload={beforeUpload}
            showUploadList={false}
            disabled={loading}
          >
            <Button type="primary" icon={<UploadOutlined />} loading={loading}>
              上传文件（支持 Excel/Word）
            </Button>
          </Upload>
        }
      >
        <Table
          columns={columns}
          dataSource={allFiles}
          rowKey="id"
          pagination={{ pageSize: 10 }}
          loading={loading}
          locale={{ emptyText: '暂无文件，请上传文件' }}
        />
      </Card>
      
      {/* 预览模态框 */}
      <Modal
        title={`预览: ${selectedFile?.name || ''}`}
        open={previewVisible}
        onCancel={() => setPreviewVisible(false)}
        width="80%"
        footer={null}
      >
        {previewData && (
          <div style={{ maxHeight: '500px', overflow: 'auto' }}>
            {previewData.type === 'excel' ? (
              <Table
                dataSource={previewData.data.slice(1).map((row, index) => ({
                  key: index,
                  ...row.reduce((obj, cell, cellIndex) => {
                    obj[`col${cellIndex}`] = cell;
                    return obj;
                  }, {})
                }))}
                columns={previewData.data[0]?.map((header, index) => ({
                  title: header || `列${index + 1}`,
                  dataIndex: `col${index}`,
                  key: `col${index}`
                }))}
                pagination={false}
                size="small"
              />
            ) : (
              <pre style={{ 
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                background: '#f5f5f5',
                padding: '20px',
                borderRadius: '4px',
                maxHeight: '400px',
                overflow: 'auto'
              }}>
                {previewData.content}
              </pre>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default FileManage;
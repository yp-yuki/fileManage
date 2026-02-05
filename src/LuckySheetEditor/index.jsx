// LuckySheetEditor.jsx
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { 
  Button, 
  Card, 
  Select, 
  Space, 
  Typography, 
  Divider, 
  Alert, 
  message,
  Modal,
  Input,
  Tooltip,
  Spin
} from 'antd';
import { 
  SaveOutlined, 
  DownloadOutlined,
  ReloadOutlined,
  FileExcelOutlined,
  PlusOutlined,
  FileTextOutlined,
  InfoCircleOutlined
} from '@ant-design/icons';
import { useExcelData } from '@/context/DocumentDataContext';

const { Title, Text } = Typography;
const { Option } = Select;
const { TextArea } = Input;

const LuckySheetEditor = () => {
  const containerRef = useRef(null);
  const luckySheetInstance = useRef(null);
  const [loading, setLoading] = useState(false);
  const [saveModalVisible, setSaveModalVisible] = useState(false);
  const [fileName, setFileName] = useState('');
  const [fileDescription, setFileDescription] = useState('');
  const [isLuckySheetReady, setIsLuckySheetReady] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const [currentSheetData, setCurrentSheetData] = useState(null);
  
  const { 
    excelFiles, 
    activeFile, 
    getActiveFile, 
    setActiveFileById,
    addExcelFile,
    updateExcelFile 
  } = useExcelData();
  
  const currentFile = getActiveFile();

  // 清理 LuckySheet 实例
  const cleanupLuckySheet = useCallback(() => {
    if (luckySheetInstance.current) {
      try {
        if (window.luckysheet && window.luckysheet.destroy) {
          window.luckysheet.destroy();
        }
      } catch (error) {
        console.log('清理失败:', error);
      }
      luckySheetInstance.current = null;
    }
  }, []);

  // 初始化 LuckySheet 的函数
  const initializeLuckySheet = useCallback((sheetData = null) => {
    console.log('初始化 LuckySheet，数据:', sheetData ? '有' : '无');
    
    // 清理现有实例
    cleanupLuckySheet();
    
    if (!window.luckysheet) {
      console.error('LuckySheet 库未加载');
      setIsLuckySheetReady(false);
      return false;
    }

    // 延迟执行，确保 DOM 已更新
    setTimeout(() => {
      try {
        const options = {
          container: 'luckysheet-container',
          title: currentFile?.name || '新建表格',
          lang: 'zh',
          showtoolbar: true,
          showinfobar: false,
          showsheetbar: true,
          forceCalculation: true,
          showtoolbarConfig: {
            undoRedo: true,
            paintFormat: true,
            currencyFormat: true,
            percentageFormat: true,
            numberDecrease: true,
            numberIncrease: true,
            font: true,
            fontSize: true,
            bold: true,
            italic: true,
            strikethrough: true,
            underline: true,
            textColor: true,
            fillColor: true,
            border: true,
            mergeCell: true,
            horizontalAlignMode: true,
            verticalAlignMode: true,
            textWrapMode: true,
            textRotateMode: true,
            image: true,
            link: true,
            chart: false,
            postil: true,
            pivotTable: false,
            function: true,
            frozenMode: true,
            sortAndFilter: true,
            conditionalFormat: true,
            dataVerification: true,
            splitColumn: true,
            screenshot: true,
            findAndReplace: true,
            protection: true,
            print: true,
          },
          data: sheetData || [
            {
              name: "Sheet1",
              color: "",
              index: 0,
              status: 1,
              order: 0,
              celldata: [],
              config: {
                columnlen: {},
                rowlen: {},
                borderInfo: [],
                merge: {},
              },
              scrollLeft: 0,
              scrollTop: 0,
              luckysheet_select_save: [],
              calcChain: [],
              filter_select: null,
              filter: null,
              luckysheet_alternateformat_save: [],
              luckysheet_conditionformat_save: {},
              frozen: {},
              chart: [],
              image: [],
              showGridLines: 1,
              defaultRowHeight: 19,
              defaultColWidth: 73
            }
          ],
          plugins: [],
          hook: {
            updated: function() {
              console.log('表格已更新');
            }
          }
        };

        window.luckysheet.create(options);
        luckySheetInstance.current = window.luckysheet;
        console.log('LuckySheet 初始化成功');
        setIsLuckySheetReady(true);
        setInitializing(false);
        return true;
      } catch (error) {
        console.error('LuckySheet 初始化失败:', error);
        // message.error('表格初始化失败: ' + error.message);
        setIsLuckySheetReady(false);
        setInitializing(false);
        return false;
      }
    }, 100);
  }, [currentFile, cleanupLuckySheet]);

  // 监听文件变化
  useEffect(() => {
    console.log('当前文件变化:', currentFile?.name);
    
    if (!currentFile) {
      // 如果没有当前文件，初始化空白表格
      setInitializing(true);
      initializeLuckySheet();
      return;
    }

    if (currentFile?.luckySheetData) {
      setInitializing(true);
      setCurrentSheetData(currentFile.luckySheetData);
      
      // 等待 LuckySheet 库加载
      const checkAndInit = () => {
        if (window.luckysheet) {
          initializeLuckySheet(currentFile.luckySheetData);
          clearInterval(checkInterval);
        }
      };
      
      const checkInterval = setInterval(checkAndInit, 100);
      
      // 5秒后超时
      setTimeout(() => {
        clearInterval(checkInterval);
        if (!window.luckysheet) {
          message.error('LuckySheet 加载超时，请刷新页面');
          setInitializing(false);
        }
      }, 5000);
    }
  }, [currentFile, initializeLuckySheet]);

  // 监听 LuckySheet 脚本加载
  useEffect(() => {
    console.log('监听 LuckySheet 加载');
    
    const handleLuckySheetLoaded = () => {
      console.log('LuckySheet 脚本已加载');
      setIsLuckySheetReady(true);
      
      // 如果有待加载的数据，现在初始化
      if (currentSheetData) {
        setInitializing(true);
        setTimeout(() => {
          initializeLuckySheet(currentSheetData);
        }, 100);
      }
    };

    // 检查是否已经加载
    if (window.luckysheet) {
      console.log('LuckySheet 已加载');
      handleLuckySheetLoaded();
    } else {
      // 添加加载监听
      window.addEventListener('luckysheet-loaded', handleLuckySheetLoaded);
    }

    return () => {
      window.removeEventListener('luckysheet-loaded', handleLuckySheetLoaded);
      cleanupLuckySheet();
    };
  }, [currentSheetData, initializeLuckySheet, cleanupLuckySheet]);

  // 保存当前工作表
  const handleSave = () => {
    if (!window.luckysheet || !luckySheetInstance.current) {
      message.error('LuckySheet 未初始化');
      return;
    }

    setLoading(true);
    
    try {
      // 获取当前工作表数据
      const sheetData = window.luckysheet.getSheetData();
      
      if (currentFile) {
        // 更新现有文件
        const updatedFile = {
          ...currentFile,
          luckySheetData: sheetData,
          updatedAt: new Date().toISOString()
        };
        
        if (updateExcelFile) {
          updateExcelFile(updatedFile);
          message.success('文件已保存');
        } else {
          message.success('数据已保存');
        }
      } else {
        // 新文件，显示保存对话框
        setSaveModalVisible(true);
      }
    } catch (error) {
      console.error('保存失败:', error);
      message.error('保存失败: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // 确认保存新文件
  const handleConfirmSave = () => {
    if (!fileName.trim()) {
      message.warning('请输入文件名');
      return;
    }

    setLoading(true);
    
    try {
      const sheetData = window.luckysheet.getSheetData();
      
      const newFile = {
        id: Date.now().toString(),
        name: fileName,
        description: fileDescription,
        luckySheetData: sheetData,
        rawData: convertToRawData(sheetData),
        uploadedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      if (addExcelFile) {
        addExcelFile(newFile);
        setActiveFileById(newFile.id);
        message.success('文件保存成功');
        setSaveModalVisible(false);
        setFileName('');
        setFileDescription('');
      } else {
        message.warning('保存功能未实现');
      }
    } catch (error) {
      console.error('保存失败:', error);
      message.error('保存失败: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // 转换 LuckySheet 数据为原始数据
  const convertToRawData = (sheetData) => {
    const rawData = [];
    
    sheetData.forEach((sheet, sheetIndex) => {
      const sheetArray = [];
      const maxRow = Math.max(...sheet.celldata.map(cell => cell.r), 0) + 1;
      const maxCol = Math.max(...sheet.celldata.map(cell => cell.c), 0) + 1;
      
      // 初始化二维数组
      for (let r = 0; r < maxRow; r++) {
        sheetArray[r] = [];
        for (let c = 0; c < maxCol; c++) {
          sheetArray[r][c] = '';
        }
      }
      
      // 填充数据
      sheet.celldata.forEach(cell => {
        if (cell.v !== undefined) {
          sheetArray[cell.r][cell.c] = cell.v.v;
        }
      });
      
      rawData.push({
        sheetName: sheet.name,
        data: sheetArray
      });
    });
    
    return rawData;
  };

  // 导出 Excel
  const handleExport = async () => {
    if (!window.luckysheet || !luckySheetInstance.current) {
      message.error('LuckySheet 未初始化');
      return;
    }

    setLoading(true);
    
    try {
      const XLSX = await import('xlsx');
      const sheetData = window.luckysheet.getSheetData();
      
      const workbook = XLSX.utils.book_new();
      
      sheetData.forEach((sheet, index) => {
        const maxRow = Math.max(...sheet.celldata.map(cell => cell.r), 0) + 1;
        const maxCol = Math.max(...sheet.celldata.map(cell => cell.c), 0) + 1;
        
        const data = [];
        for (let r = 0; r < maxRow; r++) {
          data[r] = [];
          for (let c = 0; c < maxCol; c++) {
            data[r][c] = '';
          }
        }
        
        sheet.celldata.forEach(cell => {
          if (cell.v !== undefined) {
            data[cell.r][cell.c] = cell.v.v;
          }
        });
        
        const worksheet = XLSX.utils.aoa_to_sheet(data);
        XLSX.utils.book_append_sheet(workbook, worksheet, sheet.name || `Sheet${index + 1}`);
      });
      
      const exportName = currentFile 
        ? `${currentFile.name.replace(/\.[^/.]+$/, "")}_导出.xlsx`
        : 'export.xlsx';
      
      XLSX.writeFile(workbook, exportName);
      message.success('导出成功');
    } catch (error) {
      console.error('导出失败:', error);
      message.error('导出失败: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // 切换文件
  const handleFileChange = (fileId) => {
    setActiveFileById(fileId);
    message.success('正在切换文件...');
  };

  // 刷新表格
  const handleRefresh = () => {
    cleanupLuckySheet();
    
    // 重新触发初始化
    if (currentFile?.luckySheetData) {
      setInitializing(true);
      setTimeout(() => {
        initializeLuckySheet(currentFile.luckySheetData);
      }, 100);
    } else {
      setInitializing(true);
      setTimeout(() => {
        initializeLuckySheet();
      }, 100);
    }
    
    message.info('表格已刷新');
  };

  // 创建新文件
  const handleNewFile = () => {
    setActiveFileById(null);
    message.info('正在创建新表格...');
    
    // 延迟初始化，确保状态更新完成
    setInitializing(true);
    setTimeout(() => {
      initializeLuckySheet();
    }, 100);
  };

  return (
    <div style={{ padding: '24px', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Card
        title={
          <Space>
            <FileExcelOutlined style={{ fontSize: '24px', color: '#217346' }} />
            <Title level={3} style={{ margin: 0 }}>Excel 在线编辑器</Title>
            {initializing && (
              <Spin size="small" style={{ marginLeft: 10 }} />
            )}
          </Space>
        }
        extra={
          <Space>
            {excelFiles.length > 0 && (
              <Select
                placeholder="选择文件"
                value={activeFile}
                onChange={handleFileChange}
                style={{ width: 200 }}
                loading={loading}
              >
                {excelFiles.map(file => (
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
            )}
            
            <Button 
              icon={<PlusOutlined />}
              onClick={handleNewFile}
              disabled={loading || initializing}
            >
              新建
            </Button>
            
            <Button 
              icon={<ReloadOutlined />} 
              onClick={handleRefresh}
              loading={loading}
              disabled={initializing}
            >
              刷新
            </Button>
            
            <Button 
              type="primary" 
              icon={<SaveOutlined />} 
              onClick={handleSave}
              loading={loading}
              disabled={!isLuckySheetReady || initializing}
            >
              保存
            </Button>
            
            <Button 
              icon={<DownloadOutlined />} 
              onClick={handleExport}
              loading={loading}
              disabled={!isLuckySheetReady || initializing}
            >
              导出
            </Button>
          </Space>
        }
        style={{ marginBottom: '16px' }}
      >
        <div style={{ marginBottom: '16px' }}>
          <Space direction="vertical" style={{ width: '100%' }}>
            <Text type="secondary">
              {currentFile ? (
                <>
                  当前文件: <Text strong>{currentFile.name}</Text>
                  {currentFile.description && ` - ${currentFile.description}`}
                  {currentFile.uploadedAt && (
                    <Text type="secondary" style={{ marginLeft: '16px' }}>
                      上传于: {new Date(currentFile.uploadedAt).toLocaleString()}
                    </Text>
                  )}
                </>
              ) : (
                '未选择文件 - 正在编辑新表格'
              )}
            </Text>
            
            {currentFile?.luckySheetData?.[0]?.celldata && (
              <Text type="secondary">
                数据统计: {currentFile.luckySheetData[0].celldata.length} 个单元格
              </Text>
            )}
            
            {initializing && (
              <Alert
                message="正在初始化表格编辑器"
                description="请稍候，这可能需要几秒钟时间..."
                type="info"
                showIcon
              />
            )}
            
            {!initializing && !isLuckySheetReady && (
              <Alert
                message="表格编辑器未就绪"
                description="请确保 LuckySheet 已正确加载"
                type="warning"
                showIcon
              />
            )}
          </Space>
        </div>

        {!currentFile && excelFiles.length > 0 && (
          <Alert
            message="提示"
            description="请从下拉菜单中选择一个文件进行编辑，或点击'新建'按钮创建新表格"
            type="info"
            showIcon
            style={{ marginBottom: '16px' }}
          />
        )}

        {excelFiles.length === 0 && (
          <Alert
            message="暂无文件"
            description="请先上传 Excel 文件，然后在此处进行编辑"
            type="warning"
            showIcon
            style={{ marginBottom: '16px' }}
          />
        )}
      </Card>

      <Divider />
      
      <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
        {initializing ? (
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '100%',
            flexDirection: 'column',
            gap: '16px',
            background: '#f5f5f5',
            borderRadius: '4px'
          }}>
            <Spin size="large" />
            <Text type="secondary">正在加载表格编辑器...</Text>
          </div>
        ) : (
          <div
            ref={containerRef}
            id="luckysheet-container"
            style={{
              width: '100%',
              height: '100%',
              position: 'relative',
              border: '1px solid #d9d9d9',
              borderRadius: '4px',
              overflow: 'hidden',
              background: '#fff',
              minHeight: '400px'
            }}
          />
        )}
      </div>

      {/* 保存新文件模态框 */}
      <Modal
        title="保存文件"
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
              <Text strong>文件名</Text>
              <Input
                placeholder="请输入文件名"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                onPressEnter={handleConfirmSave}
              />
            </div>
            <div>
              <Text strong>文件描述（可选）</Text>
              <TextArea
                placeholder="请输入文件描述"
                value={fileDescription}
                onChange={(e) => setFileDescription(e.target.value)}
                rows={3}
              />
            </div>
          </Space>
        </div>
      </Modal>
    </div>
  );
};

export default LuckySheetEditor;
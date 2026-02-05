// App.jsx
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { Layout, Menu } from 'antd';
import { 
  FileExcelOutlined, 
  TableOutlined,
  FileWordOutlined,
  FolderOutlined
} from '@ant-design/icons';
import { DocumentDataProvider } from '@/context/DocumentDataContext';
import FileManage from '@/FileManage/index.jsx';
import LuckySheetEditor from '@/LuckySheetEditor';
import WordEditor from '@/WordEditor';
import './App.css';

const { Header, Content, Sider } = Layout;

function App() {
  return (
    <DocumentDataProvider>
      <Router>
        <Layout style={{ minHeight: '100vh' }}>
          <Sider collapsible>
            <div style={{ 
              height: '64px', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              color: 'white',
              fontSize: '18px',
              fontWeight: 'bold'
            }}>
              文档在线编辑器
            </div>
            <Menu theme="dark" mode="inline" defaultSelectedKeys={['1']}>
              <Menu.Item key="1" icon={<FolderOutlined />}>
                <Link to="/">文件管理</Link>
              </Menu.Item>
              <Menu.Item key="2" icon={<FileExcelOutlined />}>
                <Link to="/excelEditor">Excel 编辑器</Link>
              </Menu.Item>
              <Menu.Item key="3" icon={<FileWordOutlined />}>
                <Link to="/wordEditor">Word 编辑器</Link>
              </Menu.Item>
            </Menu>
          </Sider>
          <Layout>
            <Content style={{ margin: '16px' }}>
              <Routes>
                <Route path="/" element={<FileManage />} />
                <Route path="/excelEditor" element={<LuckySheetEditor />} />
                <Route path="/wordEditor" element={<WordEditor />} />
                <Route path="/wordEditor/:fileId" element={<WordEditor />} />
              </Routes>
            </Content>
          </Layout>
        </Layout>
      </Router>
    </DocumentDataProvider>
  );
}

export default App;
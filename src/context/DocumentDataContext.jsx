// context/DocumentDataContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';

const DocumentDataContext = createContext();

export const useDocumentData = () => useContext(DocumentDataContext);

export const DocumentDataProvider = ({ children }) => {
  const [excelFiles, setExcelFiles] = useState([]);
  const [wordFiles, setWordFiles] = useState([]); // 新增：Word文件列表
  const [activeFile, setActiveFile] = useState(null);

  // 从 localStorage 初始化
  useEffect(() => {
    const savedExcelFiles = localStorage.getItem('excelFiles');
    if (savedExcelFiles) {
      setExcelFiles(JSON.parse(savedExcelFiles));
    }
    
    const savedWordFiles = localStorage.getItem('wordFiles');
    if (savedWordFiles) {
      setWordFiles(JSON.parse(savedWordFiles));
    }
  }, []);

  // 保存到 localStorage
  useEffect(() => {
    localStorage.setItem('excelFiles', JSON.stringify(excelFiles));
  }, [excelFiles]);

  useEffect(() => {
    localStorage.setItem('wordFiles', JSON.stringify(wordFiles));
  }, [wordFiles]);

  // Excel相关函数
  const addExcelFile = (fileData) => {
    const newFile = {
      id: Date.now().toString(),
      name: fileData.name,
      type: 'excel',
      uploadedAt: new Date().toISOString(),
      luckySheetData: fileData.luckySheetData,
      rawData: fileData.rawData
    };
    
    setExcelFiles(prev => [...prev, newFile]);
    setActiveFile(newFile.id);
    return newFile;
  };

  // Word相关函数
  const addWordFile = (fileData) => {
    const newFile = {
      id: Date.now().toString(),
      name: fileData.name,
      type: 'word',
      content: fileData.content,
      htmlContent: fileData.htmlContent,
      uploadedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    setWordFiles(prev => [...prev, newFile]);
    setActiveFile(newFile.id);
    return newFile;
  };

  const updateWordFile = (fileId, content, htmlContent) => {
    setWordFiles(prev => 
      prev.map(file => 
        file.id === fileId 
          ? { 
              ...file, 
              content, 
              htmlContent,
              updatedAt: new Date().toISOString() 
            }
          : file
      )
    );
  };

  // 通用函数
  const setActiveFileById = (fileId) => {
    setActiveFile(fileId);
  };

  const getActiveFile = () => {
    const allFiles = [...excelFiles, ...wordFiles];
    return allFiles.find(file => file.id === activeFile);
  };

  const getAllFiles = () => {
    return [...excelFiles, ...wordFiles];
  };

  const getFileById = (fileId) => {
    const allFiles = [...excelFiles, ...wordFiles];
    return allFiles.find(file => file.id === fileId);
  };

  const deleteFileById = (fileId) => {
    // 从Excel文件列表中删除
    setExcelFiles(prev => prev.filter(file => file.id !== fileId));
    // 从Word文件列表中删除
    setWordFiles(prev => prev.filter(file => file.id !== fileId));
  };

  return (
    <DocumentDataContext.Provider value={{
      // Excel
      excelFiles,
      addExcelFile,
      
      // Word
      wordFiles,
      addWordFile,
      updateWordFile,
      
      // 通用
      activeFile,
      getActiveFile,
      setActiveFileById,
      getAllFiles,
      getFileById,
      deleteFileById
    }}>
      {children}
    </DocumentDataContext.Provider>
  );
};

// 保持向后兼容
export const ExcelDataProvider = DocumentDataProvider;
export const useExcelData = useDocumentData;
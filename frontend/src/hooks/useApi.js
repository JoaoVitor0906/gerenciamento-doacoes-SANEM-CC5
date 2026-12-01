import { useState, useCallback } from 'react';

const buildFriendlyApiMessage = (error) => {
  if (!error) {
    return 'Erro desconhecido. Tente novamente.';
  }

  if (error.response) {
    const { message, errors, error: errorTitle } = error.response;

    if (message) {
      return message;
    }

    if (errors && Object.values(errors).length > 0) {
      return Object.values(errors).join('; ');
    }

    if (errorTitle) {
      return errorTitle;
    }
  }

  if (error.message) {
    return error.message;
  }

  return 'Erro desconhecido. Tente novamente.';
};

// Hook personalizado para gerenciar estado da API
export const useApi = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const execute = useCallback(async (apiCall) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await apiCall();
      return result;
    } catch (err) {
      const errorMessage = buildFriendlyApiMessage(err);
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    loading,
    error,
    execute,
    clearError,
  };
};

// Hook específico para listas de dados
export const useApiList = (apiCall) => {
  const [data, setData] = useState([]);
  const { loading, error, execute, clearError } = useApi();

  const loadData = useCallback(async (filters = {}) => {
    try {
      const result = await execute(() => apiCall(filters));
      setData(result || []);
      return result;
    } catch (err) {
      setData([]);
      throw err;
    }
  }, [apiCall, execute]);

  const addItem = useCallback((newItem) => {
    setData(prev => [...prev, newItem]);
  }, []);

  const updateItem = useCallback((id, updatedItem) => {
    setData(prev => prev.map(item => 
      item.id === id ? { ...item, ...updatedItem } : item
    ));
  }, []);

  const removeItem = useCallback((id) => {
    setData(prev => prev.filter(item => item.id !== id));
  }, []);

  return {
    data,
    loading,
    error,
    loadData,
    addItem,
    updateItem,
    removeItem,
    clearError,
  };
};

export const useApiPage = (apiCall, initialPageSize = 10) => {
  const [data, setData] = useState([]);
  const [pageInfo, setPageInfo] = useState({
    number: 0,
    size: initialPageSize,
    totalPages: 0,
    totalElements: 0,
  });
  const { loading, error, execute, clearError } = useApi();

  const loadPage = useCallback(async (filters = {}, page = 0, size = pageInfo.size) => {
    try {
      const result = await execute(async () => {
        const requestedPage = await apiCall(filters, page, size);
        const finalPage = requestedPage?.totalPages > 0 && page >= requestedPage.totalPages
          ? await apiCall(filters, requestedPage.totalPages - 1, size)
          : requestedPage;
        if (!Array.isArray(finalPage?.content)) {
          throw new Error('Resposta paginada inválida recebida do servidor.');
        }
        return finalPage;
      });

      setData(result.content);
      setPageInfo({
        number: result.number ?? page,
        size: result.size ?? size,
        totalPages: result.totalPages ?? 0,
        totalElements: result.totalElements ?? result.content.length,
      });
      return result.content;
    } catch (err) {
      setData([]);
      setPageInfo({ number: 0, size, totalPages: 0, totalElements: 0 });
      throw err;
    }
  }, [apiCall, execute, pageInfo.size]);

  return {
    data,
    pageInfo,
    loading,
    error,
    loadPage,
    clearError,
  };
};

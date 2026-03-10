import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 响应拦截器
api.interceptors.response.use(
  response => response.data,
  error => {
    const message = error.response?.data?.error?.message || error.message || '请求失败'
    return Promise.reject(new Error(message))
  }
)

// 账号相关
export const accountApi = {
  getAll: (params?: { page?: number; pageSize?: number; platform?: string }) =>
    api.get('/accounts', { params }),
  getById: (id: string) => api.get(`/accounts/${id}`),
  create: (data: any) => api.post('/accounts', data),
  update: (id: string, data: any) => api.put(`/accounts/${id}`, data),
  delete: (id: string) => api.delete(`/accounts/${id}`),
  verify: (id: string) => api.post(`/accounts/${id}/verify`)
}

// 监控内容相关
export const contentApi = {
  getAll: (params?: { page?: number; pageSize?: number; platform?: string }) =>
    api.get('/contents', { params }),
  getById: (id: string) => api.get(`/contents/${id}`),
  create: (data: any) => api.post('/contents', data),
  update: (id: string, data: any) => api.put(`/contents/${id}`, data),
  delete: (id: string) => api.delete(`/contents/${id}`),
  enable: (id: string) => api.post(`/contents/${id}/enable`),
  disable: (id: string) => api.post(`/contents/${id}/disable`),
  refresh: (id: string) => api.post(`/contents/${id}/refresh`)
}

// 评论相关
export const commentApi = {
  getAll: (params?: { page?: number; pageSize?: number; contentId?: string }) =>
    api.get('/comments', { params }),
  getById: (id: string) => api.get(`/comments/${id}`),
  create: (data: any) => api.post('/comments', data),
  update: (id: string, data: any) => api.put(`/comments/${id}`, data),
  delete: (id: string) => api.delete(`/comments/${id}`),
  updateAnalysis: (id: string, data: any) => api.put(`/comments/${id}/analysis`, data)
}

// AI配置相关
export const aiApi = {
  getAll: (params?: { page?: number; pageSize?: number; provider?: string }) =>
    api.get('/ai', { params }),
  getById: (id: string) => api.get(`/ai/${id}`),
  create: (data: any) => api.post('/ai', data),
  update: (id: string, data: any) => api.put(`/ai/${id}`, data),
  delete: (id: string) => api.delete(`/ai/${id}`),
  test: (id: string) => api.post(`/ai/${id}/test`),
  getProviders: () => api.get('/ai/providers/models')
}

// 策略相关
export const strategyApi = {
  getAll: (params?: { page?: number; pageSize?: number; type?: string }) =>
    api.get('/strategies', { params }),
  getById: (id: string) => api.get(`/strategies/${id}`),
  create: (data: any) => api.post('/strategies', data),
  update: (id: string, data: any) => api.put(`/strategies/${id}`, data),
  delete: (id: string) => api.delete(`/strategies/${id}`),
  setDefault: (id: string) => api.post(`/strategies/${id}/default`),
  getDefault: (type: string) => api.get(`/strategies/default/${type}`),
  copy: (id: string, name?: string) => api.post(`/strategies/${id}/copy`, { name })
}

// 白名单相关
export const whitelistApi = {
  getAll: (params?: { page?: number; pageSize?: number; platform?: string }) =>
    api.get('/whitelist', { params }),
  getById: (id: string) => api.get(`/whitelist/${id}`),
  create: (data: any) => api.post('/whitelist', data),
  update: (id: string, data: any) => api.put(`/whitelist/${id}`, data),
  delete: (id: string) => api.delete(`/whitelist/${id}`),
  check: (data: any) => api.post('/whitelist/check', data),
  export: (params?: { platform?: string }) => api.get('/whitelist/export', { params })
}

// 日志相关
export const logApi = {
  getAll: (params?: { page?: number; pageSize?: number; type?: string }) =>
    api.get('/logs', { params }),
  getById: (id: string) => api.get(`/logs/${id}`),
  create: (data: any) => api.post('/logs', data),
  delete: (id: string) => api.delete(`/logs/${id}`),
  getStats: (days?: number) => api.get('/logs/stats/overview', { params: { days } }),
  getStatsByType: (days?: number) => api.get('/logs/stats/by-type', { params: { days } }),
  getStatsByLevel: (days?: number) => api.get('/logs/stats/by-level', { params: { days } }),
  cleanup: (days?: number) => api.delete('/logs/cleanup', { params: { days } })
}

// 系统相关
export const systemApi = {
  health: () => api.get('/health'),
  status: () => api.get('/status')
}

export default api
import api from './api'

export const register = (payload) => api.post('/auth/register', payload)
export const login = (payload) => api.post('/auth/login', payload)
export const refresh = (refreshToken) => api.post('/auth/refresh', { refreshToken })
export const logout = (refreshToken) => api.post('/auth/logout', { refreshToken })
export const getProfile = () => api.get('/auth/profile')
export const updateProfile = (payload) => api.put('/auth/profile', payload)
export const getAllUsers = () => api.get('/admin/users')

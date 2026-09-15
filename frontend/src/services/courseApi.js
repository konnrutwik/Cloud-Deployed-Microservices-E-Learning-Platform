import api from './api'

export const getCourses = (params) => api.get('/courses', { params })
export const getCourseById = (id) => api.get(`/courses/${id}`)
export const getMyInstructorCourses = () => api.get('/courses/my')
export const createCourse = (payload) => api.post('/courses', payload)
export const updateCourse = (id, payload) => api.put(`/courses/${id}`, payload)
export const deleteCourse = (id) => api.delete(`/courses/${id}`)

export const getCategories = () => api.get('/categories')
export const createCategory = (payload) => api.post('/categories', payload)

export const getModules = (courseId) => api.get(`/courses/${courseId}/modules`)
export const addModule = (courseId, payload) => api.post(`/courses/${courseId}/modules`, payload)
export const updateModule = (courseId, moduleId, payload) => api.put(`/courses/${courseId}/modules/${moduleId}`, payload)
export const deleteModule = (courseId, moduleId) => api.delete(`/courses/${courseId}/modules/${moduleId}`)

export const enrollInCourse = (courseId) => api.post(`/courses/${courseId}/enroll`)
export const getMyEnrollments = () => api.get('/enrollments/my-courses')
export const getEnrolledStudents = (courseId) => api.get(`/courses/${courseId}/students`)

export const markModuleComplete = (courseId, moduleId) => api.post('/progress', { courseId, moduleId })
export const getCourseProgress = (courseId) => api.get(`/progress/course/${courseId}`)

export const getStudentAnalytics = () => api.get('/analytics/student')
export const getInstructorAnalytics = () => api.get('/analytics/instructor')

export const getAdminCourses = () => api.get('/admin/courses')
export const adminDeleteCourse = (id) => api.delete(`/admin/courses/${id}`)
export const getAdminStats = () => api.get('/admin/stats')

import React from 'react'
import { Routes, Route } from 'react-router-dom'

import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import ProtectedRoute from './routes/ProtectedRoute.jsx'

import Home from './pages/public/Home.jsx'
import Login from './pages/public/Login.jsx'
import Register from './pages/public/Register.jsx'
import Courses from './pages/public/Courses.jsx'
import CourseDetails from './pages/public/CourseDetails.jsx'

import StudentDashboard from './pages/student/Dashboard.jsx'
import MyCourses from './pages/student/MyCourses.jsx'
import CourseLearning from './pages/student/CourseLearning.jsx'
import StudentProgress from './pages/student/Progress.jsx'
import Profile from './pages/student/Profile.jsx'

import InstructorDashboard from './pages/instructor/Dashboard.jsx'
import InstructorMyCourses from './pages/instructor/MyCourses.jsx'
import CourseForm from './pages/instructor/CourseForm.jsx'
import ManageModules from './pages/instructor/ManageModules.jsx'
import InstructorStudents from './pages/instructor/Students.jsx'

import AdminDashboard from './pages/admin/Dashboard.jsx'
import AdminUsers from './pages/admin/Users.jsx'
import AdminCourses from './pages/admin/Courses.jsx'
import AdminStatistics from './pages/admin/Statistics.jsx'

function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-6 py-24 text-center">
      <h1 className="font-display text-4xl">404</h1>
      <p className="mt-2 text-ink/60">This page doesn't exist.</p>
    </div>
  )
}

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          {/* Public */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/courses/:id" element={<CourseDetails />} />

          {/* Student */}
          <Route path="/student" element={<ProtectedRoute allowedRoles={['STUDENT']}><StudentDashboard /></ProtectedRoute>} />
          <Route path="/student/courses" element={<ProtectedRoute allowedRoles={['STUDENT']}><MyCourses /></ProtectedRoute>} />
          <Route path="/student/learn/:courseId" element={<ProtectedRoute allowedRoles={['STUDENT']}><CourseLearning /></ProtectedRoute>} />
          <Route path="/student/progress" element={<ProtectedRoute allowedRoles={['STUDENT']}><StudentProgress /></ProtectedRoute>} />
          <Route path="/student/profile" element={<ProtectedRoute allowedRoles={['STUDENT']}><Profile /></ProtectedRoute>} />

          {/* Instructor */}
          <Route path="/instructor" element={<ProtectedRoute allowedRoles={['INSTRUCTOR']}><InstructorDashboard /></ProtectedRoute>} />
          <Route path="/instructor/courses" element={<ProtectedRoute allowedRoles={['INSTRUCTOR']}><InstructorMyCourses /></ProtectedRoute>} />
          <Route path="/instructor/courses/new" element={<ProtectedRoute allowedRoles={['INSTRUCTOR']}><CourseForm mode="create" /></ProtectedRoute>} />
          <Route path="/instructor/courses/:id/edit" element={<ProtectedRoute allowedRoles={['INSTRUCTOR']}><CourseForm mode="edit" /></ProtectedRoute>} />
          <Route path="/instructor/courses/:id/modules" element={<ProtectedRoute allowedRoles={['INSTRUCTOR']}><ManageModules /></ProtectedRoute>} />
          <Route path="/instructor/courses/:id/students" element={<ProtectedRoute allowedRoles={['INSTRUCTOR']}><InstructorStudents /></ProtectedRoute>} />
          <Route path="/instructor/profile" element={<ProtectedRoute allowedRoles={['INSTRUCTOR']}><Profile /></ProtectedRoute>} />

          {/* Admin */}
          <Route path="/admin" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminUsers /></ProtectedRoute>} />
          <Route path="/admin/courses" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminCourses /></ProtectedRoute>} />
          <Route path="/admin/statistics" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminStatistics /></ProtectedRoute>} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

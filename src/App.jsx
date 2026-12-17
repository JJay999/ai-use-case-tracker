import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute, { GuestOnlyRoute, ManagerRoute } from './components/ProtectedRoute'
import Login from './pages/Login'
import SignUp from './pages/SignUp'
import MyUseCases from './pages/MyUseCases'
import NewUseCase from './pages/NewUseCase'
import UseCaseDetail from './pages/UseCaseDetail'
import EditUseCase from './pages/EditUseCase'
import Review from './pages/Review'
import Dashboard from './pages/Dashboard'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Only for visitors who are not logged in */}
        <Route element={<GuestOnlyRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
        </Route>

        {/* Behind login */}
        <Route element={<ProtectedRoute />}>
          <Route path="/use-cases" element={<MyUseCases />} />
          <Route path="/use-cases/new" element={<NewUseCase />} />
          <Route path="/use-cases/:id" element={<UseCaseDetail />} />
          <Route path="/use-cases/:id/edit" element={<EditUseCase />} />

          {/* Managers only (employees -> /use-cases) */}
          <Route element={<ManagerRoute />}>
            <Route path="/review" element={<Review />} />
            <Route path="/dashboard" element={<Dashboard />} />
          </Route>
        </Route>

        {/* "/" and unknown paths: go to My use cases (or /login if not logged in) */}
        <Route path="*" element={<Navigate to="/use-cases" replace />} />
      </Route>
    </Routes>
  )
}

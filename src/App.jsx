import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute, { GuestOnlyRoute } from './components/ProtectedRoute'
import Login from './pages/Login'
import SignUp from './pages/SignUp'
import MyUseCases from './pages/MyUseCases'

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
        </Route>

        {/* "/" and unknown paths: go to My use cases (or /login if not logged in) */}
        <Route path="*" element={<Navigate to="/use-cases" replace />} />
      </Route>
    </Routes>
  )
}

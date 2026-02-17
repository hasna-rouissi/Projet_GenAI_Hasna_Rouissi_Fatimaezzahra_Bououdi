import { Navigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import LoadingSpinner from '../shared/LoadingSpinner'

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth()

  if (loading) {
    return <LoadingSpinner />
  }

  if (user?.isAuthenticated) {
    const redirectPath = user.type === 'patient' ? '/patient' : '/medecin'
    return <Navigate to={redirectPath} replace />
  }

  return children
}

export default PublicRoute
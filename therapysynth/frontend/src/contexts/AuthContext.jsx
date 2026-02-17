import React, { createContext, useState, useContext, useEffect } from 'react'
import { authService } from '../services/auth'

const AuthContext = createContext({})

export const useAuth = () => useContext(AuthContext)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const token = localStorage.getItem('token')
    const userType = localStorage.getItem('user_type')
    const userId = localStorage.getItem('user_id')

    if (token && userType && userId) {
      setUser({
        token,
        type: userType,
        id: userId,
        isAuthenticated: true
      })
    }
    setLoading(false)
  }, [])

  const login = async (email, password, userType) => {
    try {
      setError(null)
      let response
      
      if (userType === 'patient') {
        response = await authService.loginPatient(email, password)
      } else {
        response = await authService.loginMedecin(email, password)
      }

      const { access_token, user_type, user_id } = response.data
      
      localStorage.setItem('token', access_token)
      localStorage.setItem('user_type', user_type)
      localStorage.setItem('user_id', user_id)

      setUser({
        token: access_token,
        type: user_type,
        id: user_id,
        isAuthenticated: true
      })

      return { success: true }
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur de connexion')
      return { success: false, error: err.response?.data?.detail }
    }
  }

  const register = async (userData, userType) => {
    try {
      setError(null)
      let response
      
      if (userType === 'patient') {
        response = await authService.registerPatient(userData)
      } else {
        response = await authService.registerMedecin(userData)
      }

      return { success: true, data: response.data }
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur d\'inscription')
      return { success: false, error: err.response?.data?.detail }
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user_type')
    localStorage.removeItem('user_id')
    setUser(null)
  }

  const value = {
    user,
    loading,
    error,
    login,
    register,
    logout,
    isAuthenticated: !!user?.isAuthenticated,
    userType: user?.type,
    userId: user?.id
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
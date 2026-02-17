import { AppBar, Toolbar, Typography, Button, Box, Avatar } from '@mui/material'
import { useAuth } from '../../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'
import { MedicalServices, Psychology } from '@mui/icons-material'

const Navbar = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const isAuthenticated = user?.isAuthenticated

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const getUserDisplay = () => {
    if (!user) return ''
    return user.type === 'patient' ? 'Patient' : 'Médecin'
  }

  return (
    <AppBar position="static" color="default" elevation={1}>
      <Toolbar>
        <Box sx={{ display: 'flex', alignItems: 'center', flexGrow: 1, gap: 1 }}>
          <Psychology color="primary" />
          <Typography variant="h6" component="div" sx={{ fontWeight: 700 }}>
            Therapy<span style={{ color: '#3b82f6' }}>Synth</span>
          </Typography>
        </Box>

        {isAuthenticated ? (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main' }}>
                {user.type === 'patient' ? 'P' : 'M'}
              </Avatar>
              <Typography variant="body2">
                {getUserDisplay()}
              </Typography>
            </Box>
            <Button
              variant="outlined"
              size="small"
              onClick={handleLogout}
            >
              Déconnexion
            </Button>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button color="primary" href="/login">
              Connexion
            </Button>
            <Button variant="contained" color="primary" href="/register">
              Inscription
            </Button>
          </Box>
        )}
      </Toolbar>
    </AppBar>
  )
}

export default Navbar
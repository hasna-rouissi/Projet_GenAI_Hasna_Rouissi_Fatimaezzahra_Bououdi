import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { useAuth } from '../../contexts/AuthContext'
import {
  TextField,
  Button,
  Box,
  Typography,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material'
import { Person, MedicalServices } from '@mui/icons-material'

const schema = yup.object({
  email: yup.string().email('Email invalide').required('Email requis'),
  password: yup.string().min(6, 'Minimum 6 caractères').required('Mot de passe requis'),
  userType: yup.string().oneOf(['patient', 'medecin']).required('Type d\'utilisateur requis'),
})

const LoginForm = () => {
  const { login, error } = useAuth()
  const [loading, setLoading] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      userType: 'patient',
    },
  })

  const onSubmit = async (data) => {
    setLoading(true)
    await login(data.email, data.password, data.userType)
    setLoading(false)
  }

  return (
    <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ mt: 3 }}>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <FormControl fullWidth sx={{ mb: 3 }}>
        <InputLabel>Je suis</InputLabel>
        <Select
          {...register('userType')}
          label="Je suis"
          error={!!errors.userType}
        >
          <MenuItem value="patient">
            <Box display="flex" alignItems="center" gap={1}>
              <Person fontSize="small" />
              <span>Patient</span>
            </Box>
          </MenuItem>
          <MenuItem value="medecin">
            <Box display="flex" alignItems="center" gap={1}>
              <MedicalServices fontSize="small" />
              <span>Médecin</span>
            </Box>
          </MenuItem>
        </Select>
        {errors.userType && (
          <Typography color="error" variant="caption">
            {errors.userType.message}
          </Typography>
        )}
      </FormControl>

      <TextField
        fullWidth
        label="Email"
        type="email"
        {...register('email')}
        error={!!errors.email}
        helperText={errors.email?.message}
        sx={{ mb: 3 }}
      />

      <TextField
        fullWidth
        label="Mot de passe"
        type="password"
        {...register('password')}
        error={!!errors.password}
        helperText={errors.password?.message}
        sx={{ mb: 3 }}
      />

      <Button
        type="submit"
        fullWidth
        variant="contained"
        size="large"
        disabled={loading}
        sx={{ py: 1.5 }}
      >
        {loading ? 'Connexion...' : 'Se connecter'}
      </Button>

      <Typography sx={{ mt: 2, textAlign: 'center' }}>
        Pas de compte ?{' '}
        <a href="/register" style={{ color: '#3b82f6', textDecoration: 'none' }}>
          S'inscrire
        </a>
      </Typography>
    </Box>
  )
}

export default LoginForm
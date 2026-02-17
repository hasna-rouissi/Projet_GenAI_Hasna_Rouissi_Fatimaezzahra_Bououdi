import { Alert, AlertTitle, Button } from '@mui/material'
import { Refresh } from '@mui/icons-material'

const ErrorMessage = ({ 
  message = 'Une erreur est survenue', 
  onRetry,
  severity = 'error' 
}) => {
  return (
    <Alert 
      severity={severity}
      action={
        onRetry && (
          <Button color="inherit" size="small" onClick={onRetry} startIcon={<Refresh />}>
            Réessayer
          </Button>
        )
      }
      sx={{ mb: 2 }}
    >
      <AlertTitle>Erreur</AlertTitle>
      {message}
    </Alert>
  )
}

export default ErrorMessage
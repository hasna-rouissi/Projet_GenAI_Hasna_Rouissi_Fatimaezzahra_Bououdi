export const formatDate = (dateString) => {
  if (!dateString) return 'N/A'
  return new Date(dateString).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export const getSeverityColor = (severity) => {
  switch (severity?.toLowerCase()) {
    case 'mild':
      return 'success'
    case 'moderate':
      return 'warning'
    case 'severe':
      return 'error'
    default:
      return 'default'
  }
}

export const getStatusColor = (status) => {
  switch (status?.toLowerCase()) {
    case 'validated':
    case 'published':
      return 'success'
    case 'proposed':
      return 'warning'
    case 'rejected':
      return 'error'
    default:
      return 'default'
  }
}

export const truncateText = (text, length = 100) => {
  if (!text) return ''
  if (text.length <= length) return text
  return text.substring(0, length) + '...'
}
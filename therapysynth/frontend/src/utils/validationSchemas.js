import * as yup from 'yup'

export const patientSchema = yup.object({
  first_name: yup.string().required('Le prénom est requis').min(2, 'Minimum 2 caractères'),
  last_name: yup.string().required('Le nom est requis').min(2, 'Minimum 2 caractères'),
  email: yup.string().email('Email invalide').required('Email requis'),
  age: yup.number().min(0, 'Âge invalide').max(120, 'Âge invalide'),
  profession: yup.string(),
  category: yup.string().oneOf(['depression', 'anxiety', 'trauma', 'burnout', 'addiction', 'general']),
  password: yup.string().min(8, 'Minimum 8 caractères').required('Mot de passe requis'),
  confirmPassword: yup.string()
    .oneOf([yup.ref('password'), null], 'Les mots de passe ne correspondent pas')
    .required('Confirmation requise'),
})

export const medecinSchema = yup.object({
  first_name: yup.string().required('Le prénom est requis').min(2, 'Minimum 2 caractères'),
  last_name: yup.string().required('Le nom est requis').min(2, 'Minimum 2 caractères'),
  email: yup.string().email('Email invalide').required('Email requis'),
  specialty: yup.string().required('Spécialité requise'),
  institution: yup.string(),
  years_experience: yup.number().min(0, 'Expérience invalide'),
  license_number: yup.string(),
  password: yup.string().min(8, 'Minimum 8 caractères').required('Mot de passe requis'),
  confirmPassword: yup.string()
    .oneOf([yup.ref('password'), null], 'Les mots de passe ne correspondent pas')
    .required('Confirmation requise'),
})

export const protocolSchema = yup.object({
  title: yup.string().required('Titre requis'),
  description: yup.string(),
  category: yup.string().required('Catégorie requise'),
  severity: yup.string(),
  duration_days: yup.number().min(1, 'Durée minimale: 1 jour'),
  objectives: yup.array().of(yup.string()),
})
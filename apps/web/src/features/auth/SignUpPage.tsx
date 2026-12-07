import { useState, type FormEvent } from 'react';
import { Link as RouterLink, Navigate, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  InputAdornment,
  TextField,
  Typography,
} from '@mui/material';
import {
  MAX_EMAIL_LENGTH,
  MAX_NAME_LENGTH,
  MIN_PASSWORD_LENGTH,
} from '@docollab/shared';
import { ApiError } from '../../lib/api';
import { Icon } from '../../components/Icon';
import { useI18n } from '../../i18n/I18nProvider';
import { useAuth } from './AuthProvider';
import { AuthLayout } from './AuthLayout';
import { useSignUp } from './queries';

export function SignUpPage() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const signUp = useSignUp();
  const { t } = useI18n();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isLoading && user) return <Navigate to="/" replace />;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    signUp.mutate(
      { name: name.trim(), email: email.trim(), password },
      {
        onSuccess: () => navigate('/', { replace: true }),
        onError: (mutationError) => {
          setError(
            mutationError instanceof ApiError
              ? mutationError.message
              : t('auth.signUpFailed'),
          );
        },
      },
    );
  };

  return (
    <AuthLayout
      icon="person_add"
      title={t('auth.createTitle')}
      subtitle={t('auth.createSubtitle')}
      footer={
        <Typography
          sx={(theme) => ({
            fontSize: 13,
            color: theme.md.color.onSurfaceVariant,
            textAlign: 'center',
          })}
        >
          {t('auth.alreadyHave')}{' '}
          <Box
            component={RouterLink}
            to="/signin"
            sx={(theme) => ({
              color: theme.md.color.primary,
              fontWeight: 500,
              textDecoration: 'none',
            })}
          >
            {t('auth.signIn')}
          </Box>
        </Typography>
      }
    >
      <Box component="form" onSubmit={submit} noValidate sx={{ display: 'grid', gap: 2 }}>
        {error && (
          <Alert severity="error" variant="outlined">
            {error}
          </Alert>
        )}

        <TextField
          label={t('auth.displayName')}
          value={name}
          onChange={(event) => setName(event.target.value)}
          autoComplete="name"
          required
          fullWidth
          autoFocus
          inputProps={{ maxLength: MAX_NAME_LENGTH }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Icon name="person" size={20} />
              </InputAdornment>
            ),
          }}
        />

        <TextField
          label={t('auth.email')}
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
          fullWidth
          inputProps={{ maxLength: MAX_EMAIL_LENGTH }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Icon name="mail" size={20} />
              </InputAdornment>
            ),
          }}
        />

        <TextField
          label={t('auth.password')}
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          required
          fullWidth
          helperText={t('auth.passwordHelper', { count: MIN_PASSWORD_LENGTH })}
          inputProps={{ minLength: MIN_PASSWORD_LENGTH }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Icon name="key" size={20} />
              </InputAdornment>
            ),
          }}
        />

        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={signUp.isPending || !name.trim() || !email.trim() || password.length < MIN_PASSWORD_LENGTH}
          startIcon={
            signUp.isPending ? (
              <CircularProgress size={18} color="inherit" />
            ) : (
              <Icon name="person_add" size={20} />
            )
          }
          sx={{ minHeight: 48 }}
        >
          {t('auth.createAccountAction')}
        </Button>
      </Box>
    </AuthLayout>
  );
}

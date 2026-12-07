import { useState, type FormEvent } from 'react';
import { Link as RouterLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  TextField,
  Typography,
} from '@mui/material';
import { MAX_EMAIL_LENGTH, MIN_PASSWORD_LENGTH } from '@docollab/shared';
import { ApiError } from '../../lib/api';
import { Icon } from '../../components/Icon';
import { useI18n } from '../../i18n/I18nProvider';
import { useAuth } from './AuthProvider';
import { AuthLayout } from './AuthLayout';
import { useSignIn } from './queries';

interface LocationState {
  from?: string;
}

export function SignInPage() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const signIn = useSignIn();
  const { t } = useI18n();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const from = (location.state as LocationState | null)?.from ?? '/';

  if (!isLoading && user) return <Navigate to={from} replace />;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    signIn.mutate(
      { email: email.trim(), password },
      {
        onSuccess: () => navigate(from, { replace: true }),
        onError: (mutationError) => {
          setError(
            mutationError instanceof ApiError
              ? mutationError.message
              : t('auth.signInFailed'),
          );
        },
      },
    );
  };

  const useDemoAccount = () => {
    setEmail('demo@docollab.dev');
    setPassword('docollab-demo');
    setError(null);
  };

  return (
    <AuthLayout
      icon="lock"
      title={t('auth.welcomeTitle')}
      subtitle={t('auth.welcomeSubtitle')}
      footer={
        <Typography
          sx={(theme) => ({
            fontSize: 13,
            color: theme.md.color.onSurfaceVariant,
            textAlign: 'center',
          })}
        >
          {t('auth.newTo')}{' '}
          <Box
            component={RouterLink}
            to="/signup"
            sx={(theme) => ({
              color: theme.md.color.primary,
              fontWeight: 500,
              textDecoration: 'none',
            })}
          >
            {t('auth.createAccount')}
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
          label={t('auth.email')}
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
          fullWidth
          autoFocus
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
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          required
          fullWidth
          inputProps={{ minLength: MIN_PASSWORD_LENGTH }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Icon name="key" size={20} />
              </InputAdornment>
            ),
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                  onClick={() => setShowPassword((value) => !value)}
                  edge="end"
                >
                  <Icon name={showPassword ? 'visibility_off' : 'visibility'} size={20} />
                </IconButton>
              </InputAdornment>
            ),
          }}
        />

        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={signIn.isPending || !email.trim() || !password}
          startIcon={
            signIn.isPending ? <CircularProgress size={18} color="inherit" /> : <Icon name="login" size={20} />
          }
          sx={{ minHeight: 48 }}
        >
          {t('auth.signIn')}
        </Button>

        <Button variant="text" onClick={useDemoAccount} disabled={signIn.isPending}>
          {t('auth.useDemo')}
        </Button>
      </Box>

      <Box
        sx={(theme) => ({
          mt: 2.5,
          p: 1.5,
          borderRadius: 'var(--md-sys-shape-corner-medium)',
          backgroundColor: theme.md.color.surfaceContainerHigh,
          color: theme.md.color.onSurfaceVariant,
          fontSize: 12,
          lineHeight: '18px',
        })}
      >
        <strong>{t('auth.demoLabel')}:</strong> demo@docollab.dev · docollab-demo
        <br />
        <strong>{t('auth.teammateLabel')}:</strong> teammate@docollab.dev · docollab-demo
      </Box>
    </AuthLayout>
  );
}

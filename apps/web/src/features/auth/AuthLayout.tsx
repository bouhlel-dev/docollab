import type { ReactNode } from 'react';
import { Box, Card, Typography } from '@mui/material';
import { Brand } from '../../components/Brand';
import { Icon } from '../../components/Icon';
import { ThemeToggle } from '../../components/ThemeToggle';

interface AuthLayoutProps {
  icon: string;
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthLayout({ icon, title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <Box
      sx={(theme) => ({
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: 2,
        py: { xs: 8, sm: 6 },
        backgroundColor: theme.md.color.surface,
        backgroundImage: `linear-gradient(180deg, ${theme.md.color.surfaceContainerLow} 0%, ${theme.md.color.surface} 55%)`,
        position: 'relative',
      })}
    >
      <Box sx={{ position: 'absolute', top: 20, left: { xs: 20, sm: 32 } }}>
        <Brand />
      </Box>
      <Box sx={{ position: 'absolute', top: 12, right: { xs: 12, sm: 24 } }}>
        <ThemeToggle />
      </Box>

      <Card
        component="main"
        className="md-fade-in"
        sx={{
          width: '100%',
          maxWidth: 440,
          p: { xs: 3, sm: 4 },
          borderRadius: '28px',
        }}
      >
        <Box
          sx={(theme) => ({
            width: 56,
            height: 56,
            borderRadius: '18px',
            display: 'grid',
            placeItems: 'center',
            backgroundColor: theme.md.color.primaryContainer,
            color: theme.md.color.onPrimaryContainer,
            mb: 2.5,
          })}
        >
          <Icon name={icon} size={28} filled />
        </Box>

        <Typography
          component="h1"
          sx={(theme) => ({
            fontFamily: 'var(--md-sys-typescale-headline-medium-font)',
            fontSize: 28,
            lineHeight: '36px',
            fontWeight: 500,
            letterSpacing: '-0.25px',
            color: theme.md.color.onSurface,
          })}
        >
          {title}
        </Typography>
        <Typography
          sx={(theme) => ({
            mt: 0.75,
            mb: 3,
            fontSize: 14,
            lineHeight: '21px',
            color: theme.md.color.onSurfaceVariant,
          })}
        >
          {subtitle}
        </Typography>

        {children}

        <Box sx={{ mt: 3 }}>{footer}</Box>
      </Card>
    </Box>
  );
}

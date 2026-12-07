import { useMemo } from 'react';
import { Avatar, type AvatarProps } from '@mui/material';
import { createUserColorRoles } from '@docollab/ui-theme';
import { useColorMode } from '../app/theme';
import { initials } from '../features/identity/IdentityProvider';

export interface UserAvatarProps extends Omit<AvatarProps, 'children'> {
  userId: string;
  name: string;
  size?: number;
  outlined?: boolean;
}

export function UserAvatar({ userId, name, size = 32, outlined = false, sx, ...rest }: UserAvatarProps) {
  const { mode } = useColorMode();
  const colors = useMemo(() => createUserColorRoles(userId, mode), [userId, mode]);

  return (
    <Avatar
      alt={name}
      sx={[
        (theme) => ({
          width: size,
          height: size,
          fontSize: Math.max(11, Math.round(size * 0.38)),
          fontWeight: 600,
          backgroundColor: colors.container,
          color: colors.onContainer,
          border: outlined ? `2px solid ${theme.md.color.surface}` : 'none',
          boxShadow: outlined ? `0 0 0 1px ${theme.md.color.outlineVariant}` : 'none',
        }),
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      {...rest}
    >
      {initials(name)}
    </Avatar>
  );
}

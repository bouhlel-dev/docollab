import { IconButton as MuiIconButton, Tooltip, type IconButtonProps } from '@mui/material';
import { Icon } from './Icon';

export interface AppIconButtonProps extends Omit<IconButtonProps, 'children' | 'aria-label'> {
  icon: string;
  label: string;
  iconSize?: number;
  filled?: boolean;
  active?: boolean;
  tooltip?: boolean;
}

export function AppIconButton({
  icon,
  label,
  iconSize = 20,
  filled = false,
  active = false,
  tooltip = true,
  sx,
  ...rest
}: AppIconButtonProps) {
  const button = (
    <MuiIconButton
      aria-label={label}
      sx={[
        (theme) => ({
          width: 40,
          height: 40,
          color: active ? theme.md.color.onSecondaryContainer : theme.md.color.onSurfaceVariant,
          backgroundColor: active ? theme.md.color.secondaryContainer : 'transparent',
          '&:hover': active
            ? { backgroundColor: theme.md.color.secondaryContainer }
            : { backgroundColor: theme.md.color.surfaceContainerHigh },
        }),
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      {...rest}
    >
      <Icon name={icon} size={iconSize} filled={filled} />
    </MuiIconButton>
  );

  if (!tooltip) return button;

  // A disabled button does not fire pointer events, so MUI needs a wrapper
  // element to show the tooltip and to silence the disabled-child warning.
  const trigger = rest.disabled ? (
    <span style={{ display: 'inline-flex' }}>{button}</span>
  ) : (
    button
  );

  return (
    <Tooltip title={label} enterDelay={500} describeChild>
      {trigger}
    </Tooltip>
  );
}

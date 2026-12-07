import { useColorMode } from '../app/theme';
import { useI18n } from '../i18n/I18nProvider';
import { AppIconButton } from './AppIconButton';

export function ThemeToggle() {
  const { mode, toggle } = useColorMode();
  const { t } = useI18n();
  const next = mode === 'dark' ? 'light' : 'dark';
  return (
    <AppIconButton
      icon={mode === 'dark' ? 'light_mode' : 'dark_mode'}
      label={next === 'light' ? t('theme.switchToLight') : t('theme.switchToDark')}
      onClick={toggle}
    />
  );
}

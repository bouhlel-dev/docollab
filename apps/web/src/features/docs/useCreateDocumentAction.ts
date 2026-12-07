import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useSnackbar } from '../../components/SnackbarProvider';
import { useI18n } from '../../i18n/I18nProvider';
import { ApiError } from '../../lib/api';
import { documentKeys, useCreateDocument } from './queries';

export function useCreateDocumentAction() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { notify } = useSnackbar();
  const { t } = useI18n();
  const mutation = useCreateDocument();

  const createDocument = useCallback(async () => {
    try {
      const document = await mutation.mutateAsync(undefined);
      queryClient.setQueryData(documentKeys.detail(document.id), document);
      await queryClient.invalidateQueries({ queryKey: documentKeys.all });
      notify(t('docs.created'));
      navigate(`/doc/${document.id}`);
    } catch (error) {
      notify(
        error instanceof ApiError ? error.message : t('docs.createFailed'),
        { actionLabel: t('common.dismiss') },
      );
    }
  }, [mutation, navigate, notify, queryClient, t]);

  return { createDocument, isCreating: mutation.isPending };
}

import { useCallback } from 'react';
import { useResource, errorMessage } from '../../../shared/hooks/useResource';
import type { PaymentMethod, ReasonCode, ReasonCodeType } from '../models/configTypes';
import {
  fetchPaymentMethods,
  createPaymentMethod,
  updatePaymentMethod,
  setPaymentMethodActive,
  fetchReasonCodes,
  createReasonCode,
  updateReasonCode,
  setReasonCodeActive,
  fetchStudentDiscount,
  saveStudentDiscount,
} from '../models/configApi';
import { notifySuccess } from '../../../shared/utils/notify';

export const useConfigViewModel = () => {
  const paymentsQuery = useResource('/reference/payment-methods', fetchPaymentMethods);
  const reasonsQuery = useResource('/reference/reason-codes', fetchReasonCodes);
  const discountsQuery = useResource('/identity/workspace/discounts', fetchStudentDiscount);
  const paymentMethods: PaymentMethod[] = paymentsQuery.data ?? [];
  const reasonCodes: ReasonCode[] = reasonsQuery.data ?? [];
  const isLoading = paymentsQuery.isPending || reasonsQuery.isPending;
  const error = errorMessage(paymentsQuery.error ?? reasonsQuery.error);
  const { refetch: refetchPayments } = paymentsQuery;
  const { refetch: refetchReasons } = reasonsQuery;

  const load = useCallback(async () => {
    await Promise.all([refetchPayments(), refetchReasons()]);
  }, [refetchPayments, refetchReasons]);

  const handleCreatePaymentMethod = async (name: string, type: string) => {
    await createPaymentMethod(name, type);
    notifySuccess('Payment method added');
    await load();
  };

  const handleTogglePaymentMethod = async (id: string, isActive: boolean) => {
    await setPaymentMethodActive(id, isActive);
    notifySuccess(isActive ? 'Payment method activated' : 'Payment method deactivated');
    await load();
  };

  const handleUpdatePaymentMethod = async (id: string, name: string, type: string) => {
    await updatePaymentMethod(id, name, type);
    notifySuccess('Payment method updated');
    await load();
  };

  const handleCreateReasonCode = async (name: string, type: ReasonCodeType) => {
    await createReasonCode(name, type);
    notifySuccess('Reason code added');
    await load();
  };

  const handleToggleReasonCode = async (id: string, isActive: boolean) => {
    await setReasonCodeActive(id, isActive);
    notifySuccess(isActive ? 'Reason code activated' : 'Reason code deactivated');
    await load();
  };

  const handleUpdateReasonCode = async (id: string, name: string, type: ReasonCodeType) => {
    await updateReasonCode(id, name, type);
    notifySuccess('Reason code updated');
    await load();
  };

  const handleSaveStudentDiscount = async (percent: number | null) => {
    await saveStudentDiscount(percent);
    notifySuccess(percent === null ? 'Student discount turned off' : 'Student discount saved');
    await discountsQuery.refetch();
  };

  return {
    paymentMethods,
    studentDiscount: discountsQuery.data ?? null,
    discountsLoading: discountsQuery.isPending,
    discountsError: errorMessage(discountsQuery.error),
    refreshDiscounts: discountsQuery.refetch,
    saveStudentDiscount: handleSaveStudentDiscount,
    reasonCodes,
    isLoading,
    error,
    refresh: load,
    createPaymentMethod: handleCreatePaymentMethod,
    togglePaymentMethod: handleTogglePaymentMethod,
    updatePaymentMethod: handleUpdatePaymentMethod,
    createReasonCode: handleCreateReasonCode,
    toggleReasonCode: handleToggleReasonCode,
    updateReasonCode: handleUpdateReasonCode,
  };
};

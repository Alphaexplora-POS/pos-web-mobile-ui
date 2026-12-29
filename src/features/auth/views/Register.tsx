import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { z } from 'zod';
import AuthLayout from '../components/AuthLayout';
import { useAuth } from '../hooks/useAuth';
import { registerSchema } from '../models/authSchemas';
import { roleHome } from '../../../shared/utils/roleHome';
import PasswordInput from '../../../shared/components/PasswordInput';
import Select from '../../../shared/components/Select';
import { BUSINESS_TYPES, businessTypeLabel } from '../../../shared/models/businessTypes';
import Spinner from '../../../shared/components/Spinner';

const registerWithConfirm = registerSchema
  .extend({ confirmPassword: z.string() })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });
type RegisterWithConfirm = z.infer<typeof registerWithConfirm>;

const BIR_CHOICES = [
  { value: 'yes', label: 'Yes', hint: 'Receipts are BIR invoices with your TIN, MIN and Permit to Use.' },
  { value: 'no', label: 'No', hint: 'Receipts are plain sales slips, without BIR details.' },
] as const;

const Register: React.FC = () => {
  const { session, isLoading, register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterWithConfirm>({
    resolver: zodResolver(registerWithConfirm),
    defaultValues: {
      businessName: '',
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  if (isLoading) return null;
  if (session) return <Navigate to={roleHome(session.role)} replace />;

  const onSubmit = async (values: RegisterWithConfirm) => {
    setError(null);
    try {
      await registerAccount({
        businessName: values.businessName,
        businessType: values.businessType,
        birAccredited: values.birAccreditation === 'yes',
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        password: values.password,
      });
      toast.success('Account created. Please wait until the user is approved.');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    }
  };

  const inputClass = (hasError: boolean) =>
    `mt-1 w-full rounded border px-3 py-2 focus:outline-none ${
      hasError ? 'border-error focus:border-error' : 'border-line focus:border-brand'
    }`;

  return (
    <AuthLayout
      title="Create your workspace"
      subtitle="Register your business and owner account. You can add branch managers and employees after you sign in."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="text-brand hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-ink-secondary">Business name</label>
            <input {...register('businessName')} className={inputClass(!!errors.businessName)} />
            {errors.businessName && (
              <p className="mt-1 text-sm text-error">{errors.businessName.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm text-ink-secondary">Business type</label>
            <Controller
              name="businessType"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={BUSINESS_TYPES.map((type) => ({ value: type, label: businessTypeLabel(type) }))}
                  placeholder="Choose one"
                  className="mt-1 w-full"
                />
              )}
            />
            {errors.businessType ? (
              <p className="mt-1 text-sm text-error">{errors.businessType.message}</p>
            ) : (
              <p className="mt-1 text-xs text-ink-muted">You cannot change this later.</p>
            )}
          </div>
        </div>
        <fieldset>
          <legend className="text-sm text-ink-secondary">Do you need BIR accreditation?</legend>
          <div className="mt-1 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {BIR_CHOICES.map((choice) => (
              <label
                key={choice.value}
                className={`flex cursor-pointer items-start gap-2 rounded border px-3 py-2 has-[:checked]:border-brand has-[:checked]:bg-brand-light ${
                  errors.birAccreditation ? 'border-error' : 'border-line'
                }`}
              >
                <input type="radio" value={choice.value} {...register('birAccreditation')} className="mt-1 accent-brand" />
                <span>
                  <span className="block text-sm font-medium text-ink-primary">{choice.label}</span>
                  <span className="block text-xs text-ink-muted">{choice.hint}</span>
                </span>
              </label>
            ))}
          </div>
          {errors.birAccreditation ? (
            <p className="mt-1 text-sm text-error">{errors.birAccreditation.message}</p>
          ) : (
            <p className="mt-1 text-xs text-ink-muted">Steward support can change this later.</p>
          )}
        </fieldset>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-ink-secondary">First name</label>
            <input {...register('firstName')} className={inputClass(!!errors.firstName)} />
            {errors.firstName && (
              <p className="mt-1 text-sm text-error">{errors.firstName.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm text-ink-secondary">Last name</label>
            <input {...register('lastName')} className={inputClass(!!errors.lastName)} />
            {errors.lastName && (
              <p className="mt-1 text-sm text-error">{errors.lastName.message}</p>
            )}
          </div>
        </div>
        <div>
          <label className="block text-sm text-ink-secondary">Email</label>
          <input type="email" autoComplete="email" {...register('email')} className={inputClass(!!errors.email)} />
          {errors.email && <p className="mt-1 text-sm text-error">{errors.email.message}</p>}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <PasswordInput
              label="Password"
              registration={register('password')}
              autoComplete="new-password"
              hasError={!!errors.password}
            />
            {errors.password && (
              <p className="mt-1 text-sm text-error">{errors.password.message}</p>
            )}
          </div>
          <div>
            <PasswordInput
              label="Confirm password"
              registration={register('confirmPassword')}
              autoComplete="new-password"
              hasError={!!errors.confirmPassword}
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-sm text-error">{errors.confirmPassword.message}</p>
            )}
          </div>
        </div>
        {error && <p className="text-sm text-error">{error}</p>}
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full items-center justify-center gap-2 bg-brand text-white rounded px-4 py-2 hover:bg-brand-dark disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <Spinner /> Creating workspace…
            </>
          ) : (
            'Create workspace'
          )}
        </button>
      </form>
    </AuthLayout>
  );
};

export default Register;
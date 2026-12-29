import type { AuthSession, LoginInput, Profile, RegisterInput } from './authTypes';
import { buildSession } from './session';
import { API_BASE_URL as API_BASE } from '../../../shared/models/apiConfig';
import { errorText, unwrapData } from '../../../shared/models/apiResponse';
import { NO_CONNECTION_MESSAGE } from '../../../shared/models/connection';

export class AuthError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'AuthError';
    this.status = status;
  }
}

const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  }).catch((err: unknown) => {
    throw err instanceof TypeError ? new TypeError(NO_CONNECTION_MESSAGE) : err;
  });
  const text = await res.text();
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    data = undefined;
  }
  if (!res.ok) {
    const message = errorText(data) ?? `The API request failed (HTTP ${res.status}). Please try again.`;
    if (res.status === 401 || res.status === 403) {
      throw new AuthError(message, res.status);
    }
    throw new Error(message);
  }
  if (!data || typeof data !== 'object') {
    throw new Error('The API returned an unexpected response. Please try again.');
  }
  return unwrapData<T>(data);
};

const postJson = <T>(path: string, body: unknown): Promise<T> =>
  request<T>(path, { method: 'POST', body: JSON.stringify(body) });

interface LoginPayload {
  userId: string;
  accessToken: string;
  profile: Profile | null;
  tenantName: string;
  tenant: { businessType: string } | null;
}

interface MePayload {
  userId: string;
  profile: Profile;
  tenantName: string;
  tenant: { businessType: string } | null;
}

export const registerTenantOwner = async (input: RegisterInput): Promise<{ email: string }> => {
  await postJson<{ userId: string; accessToken: string }>('/identity/auth/signup', {
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email,
    password: input.password,
    businessName: input.businessName,
    businessType: input.businessType,
    birAccredited: input.birAccredited,
  });

  return { email: input.email };
};

export const loginWithEmail = async (input: LoginInput): Promise<AuthSession> => {
  const payload = await postJson<LoginPayload>('/identity/auth/login', {
    email: input.email,
    password: input.password,
  });

  if (!payload.profile) {
    throw new Error('Workspace setup is incomplete. Please contact your branch owner');
  }

  return buildSession({
    profile: payload.profile,
    tenantName: payload.tenantName,
    businessType: payload.tenant?.businessType,
    accessToken: payload.accessToken,
  });
};

/** The signed-in user, null when nobody is signed in, or undefined when the server did not answer. */
export const fetchMe = async (timeoutMs = 20_000): Promise<AuthSession | null | undefined> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const payload = await request<MePayload>('/identity/auth/me', { signal: controller.signal });
    return buildSession({
      profile: payload.profile,
      tenantName: payload.tenantName,
      businessType: payload.tenant?.businessType,
      accessToken: '',
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AuthError') {
      return null;
    }
    return undefined;
  } finally {
    clearTimeout(timeout);
  }
};

export const logout = async (): Promise<void> => {
  await postJson<unknown>('/identity/auth/logout', {});
};

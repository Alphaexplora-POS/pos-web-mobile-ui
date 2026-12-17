import { useMemo } from 'react';
import { useAuth } from '../../auth';
import { roleHome } from '../../../shared/utils/roleHome';
import { CONTACT, SITE } from '../models/landingContent';
import type { CallToAction, ContactDetail, NavLink } from '../models/landingTypes';

export interface SiteViewData {
  links: NavLink[];
  demo: CallToAction;
  /** "Sign in" for visitors, "Open dashboard" for signed-in staff. */
  account: CallToAction;
  tagline: string;
  footerNote: string;
  contact: ContactDetail[];
  year: number;
}

/** Shared chrome of the public website: navigation, account link, footer details. */
export const useSiteViewModel = () => {
  const { session, isLoading, sessionError } = useAuth();

  const data = useMemo<SiteViewData>(
    () => ({
      links: SITE.links,
      demo: SITE.demo,
      account: session ? { label: 'Open dashboard', to: roleHome(session.role) } : { label: 'Sign in', to: '/login' },
      tagline: SITE.tagline,
      footerNote: SITE.footerNote,
      contact: CONTACT.details,
      year: new Date().getFullYear(),
    }),
    [session],
  );

  // A failed session check only affects the account link, which falls back to "Sign in".
  return { data, isLoading, error: sessionError };
};

import { ABOUT, HOME, SERVICES } from '../models/landingContent';
import type { AboutContent, HomeContent, ServicesContent } from '../models/landingTypes';

// The page content is bundled with the site today. Keeping the { data, isLoading, error } contract
// means moving it to an API or CMS later changes only these hooks, never the views.

interface ContentState<T> {
  data: T;
  isLoading: false;
  error: null;
}

const fromBundle = <T,>(data: T): ContentState<T> => ({ data, isLoading: false, error: null });

export const useHomeViewModel = (): ContentState<HomeContent> => fromBundle(HOME);

export const useAboutViewModel = (): ContentState<AboutContent> => fromBundle(ABOUT);

export const useServicesViewModel = (): ContentState<ServicesContent> => fromBundle(SERVICES);

/** Peso formatting used by the sample sale on the Home page. */
export const formatPeso = (amount: number): string =>
  new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount);

import {getRequestConfig} from 'next-intl/server';
import {cookies} from 'next/headers';

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const locale = cookieStore.get('NEXT_LOCALE')?.value || 'en';
  
  return {
    locale,
    messages: {
        common: (await import(`../messages/${locale}/common.json`)).default,
        landing: (await import(`../messages/${locale}/landing.json`)).default,
        analyze: (await import(`../messages/${locale}/analyze.json`)).default,
        dashboard: (await import(`../messages/${locale}/dashboard.json`)).default,
        errors: (await import(`../messages/${locale}/errors.json`)).default,
    }
  };
});

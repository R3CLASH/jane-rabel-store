import type { StrapiApp } from '@strapi/strapi/admin';
import logo from './extensions/logo.svg';
import favicon from './extensions/favicon.png';
import { ChartPie } from '@strapi/icons';

/** Jane Rabel branding for the Strapi admin (the store dashboard). */
export default {
  config: {
    auth: { logo },
    menu: { logo },
    head: { favicon },
    tutorials: false,
    notifications: { releases: false },
    translations: {
      en: {
        'Auth.form.welcome.title': 'Jane Rabel Store Dashboard',
        'Auth.form.welcome.subtitle': 'Log in to manage products, orders and content',
        'app.components.LeftMenu.navbrand.title': 'Jane Rabel',
        'app.components.LeftMenu.navbrand.workplace': 'Store dashboard',
      },
    },
    theme: {
      light: { colors: { primary100: '#fbf6e8', primary200: '#efdfb0', primary500: '#d6b350', primary600: '#cca435', primary700: '#a8862a', buttonPrimary500: '#d6b350', buttonPrimary600: '#cca435' } },
      dark: { colors: { primary100: '#1c1a14', primary200: '#3a3220', primary500: '#d6b350', primary600: '#cca435', primary700: '#e2c46b', buttonPrimary500: '#d6b350', buttonPrimary600: '#cca435' } },
    },
  },
  register(app: StrapiApp) {
    // Store analytics page (sales, visitors, products, inventory)
    app.addMenuLink({
      to: 'analytics',
      icon: ChartPie,
      intlLabel: { id: 'jr.analytics.menu', defaultMessage: 'Analytics' },
      permissions: [],
      position: 2,
      Component: () => import('./pages/Analytics'),
    });
  },
  bootstrap(_app: StrapiApp) {},
};

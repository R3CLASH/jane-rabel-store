import { getGlobal, getNavigation } from '@/lib/data';
import { mediaUrl } from '@/lib/strapi';
import AnnouncementBar from './AnnouncementBar';
import HeaderClient from './HeaderClient';

export default async function Header() {
  const [global, nav] = await Promise.all([getGlobal(), getNavigation()]);
  const menu = nav.mainMenu.map((m) => ({
    ...m,
    features: m.features?.map((f) => ({ label: f.label, url: f.url, image: mediaUrl(f.image?.url) })) ?? [],
  }));
  return (
    <>
      <AnnouncementBar items={global?.announcements ?? []} />
      <HeaderClient menu={menu} siteName={global?.siteName || 'Jane Rabel'} logoUrl={mediaUrl(global?.logo?.url) || '/logo.svg'} />
    </>
  );
}

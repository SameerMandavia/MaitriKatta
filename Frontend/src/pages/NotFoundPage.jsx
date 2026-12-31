import { House, UtensilsCrossed } from 'lucide-react';
import ButtonLink from '../components/ButtonLink.jsx';
import PageMeta from '../components/PageMeta.jsx';
import PlatePage from '../components/PlatePage.jsx';

export default function NotFoundPage() {
  return (
    <>
      <PageMeta title="Page not found" description="This page does not exist." hidden />
      <PlatePage title="This page does not exist" text="The link may be old or mistyped. The menu is a good place to start again.">
        <ButtonLink to="/menu"><UtensilsCrossed aria-hidden="true" className="size-5 shrink-0" /> View Menu</ButtonLink>
        <ButtonLink to="/" variant="outline"><House aria-hidden="true" className="size-5 shrink-0" /> Homepage</ButtonLink>
      </PlatePage>
    </>
  );
}

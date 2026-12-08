import { Link } from '../router.jsx';
import { Bare, Screen, useTitle } from './common.jsx';
import { TextLink } from './parts.jsx';

export function NotFound() {
  useTitle('Not found');
  return (
    <>
      <Bare label="A bare tree: this page does not exist" />
      <Screen>
        <h1 data-keep="text">This page is not in the orchard.</h1>
        <p class="lead" data-keep="text">The address leads nowhere.</p>
        <div class="actions" data-ground>
          <Link class="button primary" href="/orchard" data-keep="box">
            See the orchard
          </Link>
          <TextLink href="/how" data-keep="box">
            How it works
          </TextLink>
        </div>
      </Screen>
    </>
  );
}

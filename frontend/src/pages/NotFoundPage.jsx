import { LinkButton } from '../components/Button.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function NotFoundPage() {
  return (
    <EmptyState
      title="This page does not exist"
      hint="The link may be old or mistyped."
      action={<LinkButton to="/">Back to home</LinkButton>}
    />
  );
}

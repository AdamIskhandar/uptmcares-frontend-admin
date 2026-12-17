import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import { PageHeader } from '../components/Layout';
import { EmptyState } from '../components/ui';

export default function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" />
      <div className="content">
        <div className="card">
          <EmptyState icon={SearchX} title="This page doesn't exist" action={<Link to="/" className="btn btn-primary">Go to dashboard</Link>}>
            The link may be wrong, or the page may have moved.
          </EmptyState>
        </div>
      </div>
    </>
  );
}

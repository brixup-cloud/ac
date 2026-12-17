import { ArrowLeft, Search } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Section } from '../components/ui/Section';

export function NotFoundPage() {
  return (
    <Section
      eyebrow="404 Error"
      title="Page Not Found"
      subtitle="The page you requested could not be found."
    >
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <Search className="mx-auto h-10 w-10 text-sky-500" />
        <p className="mt-3 text-sm text-slate-600">
          Return home, book an appliance repair, or browse our spare parts catalog.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button to="/" variant="primary">
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Button>
          <Button to="/book-service" variant="outline">
            Book Service
          </Button>
          <Button to="/spare-parts" variant="outline">
            Spare Parts
          </Button>
        </div>
      </div>
    </Section>
  );
}

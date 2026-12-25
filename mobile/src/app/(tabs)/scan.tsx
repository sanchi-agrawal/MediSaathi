import { EmptyState, Screen } from '@/components/ui';

// Phase 2: sign-in, photo/document upload, AI extraction and review.
export default function Scan() {
  return (
    <Screen>
      <EmptyState
        icon="scan"
        title="Prescription scanning"
        message="Coming next: take or choose a photo of a prescription, and MediSaathi will read the medicines for you to review."
      />
    </Screen>
  );
}

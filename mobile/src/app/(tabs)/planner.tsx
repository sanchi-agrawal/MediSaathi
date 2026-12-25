import { EmptyState, Screen } from '@/components/ui';

// Phase 3: schedules saved on the phone, one dated reminder per dose.
export default function Planner() {
  return (
    <Screen>
      <EmptyState
        icon="calendar"
        title="No medicines scheduled yet"
        message="Coming soon: medicines you confirm from a prescription will appear here with a reminder for each dose."
      />
    </Screen>
  );
}

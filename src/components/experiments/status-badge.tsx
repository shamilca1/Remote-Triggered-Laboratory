import { Badge, StatusDot, type BadgeTone } from "@/components/ui/badge";
import type { LaboratoryAvailability, SessionStatus } from "@/types";

const sessionTone: Record<SessionStatus, { tone: BadgeTone; label: string }> = {
  INITIALIZING: { tone: "blue", label: "Initialising" },
  CONNECTING: { tone: "blue", label: "Connecting" },
  CONFIGURING: { tone: "blue", label: "Configuring" },
  WAITING_FOR_HARDWARE: { tone: "blue", label: "Waiting for hardware" },
  READY: { tone: "blue", label: "Ready" },
  RUNNING: { tone: "blue", label: "In progress" },
  COMPLETED: { tone: "green", label: "Completed" },
  CANCELLED: { tone: "neutral", label: "Cancelled" },
  ERROR: { tone: "red", label: "Error" },
};

export function SessionStatusBadge({ status }: { status: SessionStatus }) {
  const { tone, label } = sessionTone[status];
  return <Badge tone={tone}>{label}</Badge>;
}

const availabilityTone: Record<
  LaboratoryAvailability,
  { tone: BadgeTone; label: string }
> = {
  AVAILABLE: { tone: "green", label: "Available" },
  ENGAGED: { tone: "red", label: "Engaged" },
  MAINTENANCE: { tone: "amber", label: "Maintenance" },
  OFFLINE: { tone: "neutral", label: "Offline" },
};

export function AvailabilityBadge({
  availability,
}: {
  availability: LaboratoryAvailability;
}) {
  const { tone, label } = availabilityTone[availability];
  return (
    <Badge tone={tone} className="uppercase tracking-wide">
      <StatusDot tone={tone} pulse={availability === "AVAILABLE"} />
      {label}
    </Badge>
  );
}

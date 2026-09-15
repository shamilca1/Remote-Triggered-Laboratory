import type { Laboratory, LaboratoryStatus } from "@/types";

/** Physical setups. Later a `laboratories` table; live status comes from MQTT presence. */
export const laboratories: Laboratory[] = [
  {
    id: "lab-em-1",
    name: "Electrical machines lab 1",
    labNumber: "EM-L1",
    location: "Block B · Ground floor",
    setupName: "DC machine test bench A",
    controllerId: "esp32-em-01",
    supportedExperiments: [
      "dc-speed-control",
      "dc-shunt-load-test",
      "swinburnes-test",
      "dc-brake-test",
    ],
  },
  {
    id: "lab-em-2",
    name: "Electrical machines lab 2",
    labNumber: "EM-L2",
    location: "Block B · Ground floor",
    setupName: "DC machine test bench B",
    controllerId: "esp32-em-02",
    supportedExperiments: [
      "dc-speed-control",
      "dc-shunt-load-test",
      "swinburnes-test",
      "dc-brake-test",
    ],
  },
  {
    id: "lab-em-3",
    name: "Electrical machines lab 3",
    labNumber: "EM-L3",
    location: "Block B · First floor",
    setupName: "Induction machine bench",
    controllerId: "esp32-em-03",
    supportedExperiments: ["im-load-test", "im-nl-br"],
  },
  {
    id: "lab-em-4",
    name: "Transformer test bay",
    labNumber: "EM-L4",
    location: "Block B · First floor",
    setupName: "Single-phase transformer rig",
    controllerId: "esp32-em-04",
    supportedExperiments: ["transformer-oc-sc"],
  },
  {
    id: "lab-em-5",
    name: "Machines research bay",
    labNumber: "EM-L5",
    location: "Block C · Ground floor",
    setupName: "Universal machines rig",
    controllerId: "esp32-em-05",
    supportedExperiments: ["im-load-test", "im-nl-br", "transformer-oc-sc"],
  },
];

/** Seed statuses for the mock backend store. */
export const seedLaboratoryStatuses: LaboratoryStatus[] = [
  { laboratoryId: "lab-em-1", availability: "AVAILABLE", lastSeen: new Date().toISOString() },
  {
    laboratoryId: "lab-em-2",
    availability: "ENGAGED",
    currentSessionId: "EM-2026-000114",
    currentExperimentName: "Load test on DC shunt motor",
    lastSeen: new Date().toISOString(),
  },
  { laboratoryId: "lab-em-3", availability: "AVAILABLE", lastSeen: new Date().toISOString() },
  { laboratoryId: "lab-em-4", availability: "AVAILABLE", lastSeen: new Date().toISOString() },
  {
    laboratoryId: "lab-em-5",
    availability: "MAINTENANCE",
    lastSeen: new Date(Date.now() - 3 * 86400000).toISOString(),
  },
];

export function getLaboratoryById(id: string): Laboratory | undefined {
  return laboratories.find((laboratory) => laboratory.id === id);
}

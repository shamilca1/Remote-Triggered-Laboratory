import type { ExperimentReading, ExperimentSession } from "@/types";

function daysAgo(days: number, hour: number, minute: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

function reading(base: Date, offsetMin: number, values: Record<string, number>): ExperimentReading {
  return {
    timestamp: new Date(base.getTime() + offsetMin * 60000).toISOString(),
    values,
  };
}

const loadTestStart = daysAgo(21, 10, 5);
const transformerStart = daysAgo(13, 14, 30);
const speedControlStart = daysAgo(5, 9, 15);
const imStart = daysAgo(3, 11, 40);

/**
 * Seed history for the demo student. New sessions completed in the browser
 * are appended on top of these via localStorage (mock persistence only).
 */
export const seedHistory: ExperimentSession[] = [
  {
    id: "EM-2026-000102",
    studentId: "EE22B014",
    experimentId: "dc-shunt-load-test",
    laboratoryId: "lab-em-1",
    startedAt: loadTestStart.toISOString(),
    endedAt: new Date(loadTestStart.getTime() + 52 * 60000).toISOString(),
    status: "COMPLETED",
    readings: [
      reading(loadTestStart, 8, { voltage: 221.4, current: 3.1, speed: 1498, torque: 0.9, power: 686 }),
      reading(loadTestStart, 15, { voltage: 220.8, current: 6.4, speed: 1482, torque: 3.4, power: 1413 }),
      reading(loadTestStart, 22, { voltage: 220.1, current: 10.2, speed: 1466, torque: 6.1, power: 2245 }),
      reading(loadTestStart, 30, { voltage: 219.5, current: 14.0, speed: 1449, torque: 8.7, power: 3073 }),
      reading(loadTestStart, 38, { voltage: 218.9, current: 17.8, speed: 1431, torque: 11.2, power: 3896 }),
      reading(loadTestStart, 45, { voltage: 218.2, current: 20.5, speed: 1418, torque: 12.8, power: 4473 }),
    ],
  },
  {
    id: "EM-2026-000107",
    studentId: "EE22B014",
    experimentId: "transformer-oc-sc",
    laboratoryId: "lab-em-4",
    startedAt: transformerStart.toISOString(),
    endedAt: new Date(transformerStart.getTime() + 41 * 60000).toISOString(),
    status: "COMPLETED",
    readings: [
      reading(transformerStart, 6, { voltage: 57.6, current: 0.31, power: 9.2 }),
      reading(transformerStart, 12, { voltage: 114.9, current: 0.52, power: 21.5 }),
      reading(transformerStart, 18, { voltage: 172.4, current: 0.86, power: 40.8 }),
      reading(transformerStart, 24, { voltage: 229.8, current: 1.42, power: 68.4 }),
      reading(transformerStart, 33, { voltage: 11.8, current: 8.65, power: 92.6 }),
    ],
  },
  {
    id: "EM-2026-000111",
    studentId: "EE22B014",
    experimentId: "dc-speed-control",
    laboratoryId: "lab-em-1",
    startedAt: speedControlStart.toISOString(),
    endedAt: new Date(speedControlStart.getTime() + 38 * 60000).toISOString(),
    status: "COMPLETED",
    readings: [
      reading(speedControlStart, 6, { voltage: 219.6, field_current: 1.18, current: 3.2, speed: 1497 }),
      reading(speedControlStart, 11, { voltage: 190.2, field_current: 1.18, current: 3.1, speed: 1301 }),
      reading(speedControlStart, 16, { voltage: 160.4, field_current: 1.17, current: 3.0, speed: 1096 }),
      reading(speedControlStart, 20, { voltage: 130.6, field_current: 1.17, current: 3.0, speed: 894 }),
      reading(speedControlStart, 25, { voltage: 219.8, field_current: 1.05, current: 3.3, speed: 1584 }),
      reading(speedControlStart, 29, { voltage: 219.7, field_current: 0.92, current: 3.4, speed: 1668 }),
      reading(speedControlStart, 33, { voltage: 219.6, field_current: 0.81, current: 3.6, speed: 1742 }),
    ],
  },
  {
    id: "EM-2026-000113",
    studentId: "EE22B014",
    experimentId: "im-load-test",
    laboratoryId: "lab-em-3",
    startedAt: imStart.toISOString(),
    endedAt: new Date(imStart.getTime() + 9 * 60000).toISOString(),
    status: "CANCELLED",
    readings: [
      reading(imStart, 5, { voltage: 414, current: 2.7, power: 610, speed: 1493, torque: 1.1 }),
    ],
  },
];

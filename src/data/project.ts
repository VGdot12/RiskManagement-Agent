/**
 * Illustrative dataset for the prototype.
 * Product: 11 kW liquid-cooled On-Board Charger (OBC) for a BEV platform.
 * All requirements, people and dates are synthetic and exist only to exercise the agent.
 */
import type { Link, LinkType, Requirement, Stage, StageId, Team, TeamId, Asil, Priority } from "@/lib/types";

export const PROJECT = {
  key: "OBC11",
  name: "OBC-11 Gen2",
  fullName: "OBC-11 Gen2 · 11 kW On-Board Charger",
  customer: "OEM-A BEV Platform",
  asOf: "2026-11-30",
};

export const STAGES: Stage[] = [
  { id: "CUS", name: "Customer Requirements", short: "Customer", order: 1, description: "OEM component specification, as received and agreed." },
  { id: "SYS", name: "System Requirements", short: "System", order: 2, description: "System-level requirements derived from the customer specification." },
  { id: "SAF", name: "Technical Safety Requirements", short: "Safety", order: 3, description: "ISO 26262 technical safety requirements allocated from the safety concept." },
  { id: "HW", name: "Hardware Requirements", short: "Hardware", order: 4, description: "Power electronics, sensing, mechanical and thermal hardware requirements." },
  { id: "SW", name: "Software Requirements", short: "Software", order: 5, description: "Application and platform software requirements." },
  { id: "TST", name: "Verification Tests", short: "Verification", order: 6, description: "Test specifications verifying system, safety, hardware and software requirements." },
];

export const TEAMS: Team[] = [
  { id: "PGM", name: "Program Management" },
  { id: "SYS", name: "Systems Engineering" },
  { id: "FUSA", name: "Functional Safety" },
  { id: "PE", name: "Power Electronics HW" },
  { id: "MT", name: "Mechanical & Thermal" },
  { id: "SWA", name: "Embedded SW · Application" },
  { id: "SWP", name: "Embedded SW · Platform" },
  { id: "VAL", name: "Validation & Test" },
  { id: "ENV", name: "Environmental & EMC Lab" },
];

type Row = [id: string, title: string, text: string, team: TeamId, owner: string, asil: Asil, priority: Priority, start: string, end: string];

const rows: Record<StageId, Row[]> = {
  CUS: [
    ["CUS-001", "AC charging power", "The OBC shall support AC charging at up to 11 kW from a 3-phase 400 VAC, 16 A supply.", "PGM", "A. Mehta", "QM", "High", "2026-01-05", "2026-02-13"],
    ["CUS-002", "Single-phase charging", "The OBC shall support single-phase AC charging from 230 VAC at up to 32 A (7.4 kW).", "PGM", "A. Mehta", "QM", "High", "2026-01-05", "2026-02-13"],
    ["CUS-003", "Battery voltage range", "The OBC shall charge a high-voltage battery with an operating voltage range of 250 V to 470 V DC.", "PGM", "A. Mehta", "QM", "High", "2026-01-12", "2026-02-20"],
    ["CUS-004", "Charging efficiency", "The OBC shall achieve a grid-to-battery efficiency of at least 94% at rated power.", "PGM", "A. Mehta", "QM", "Medium", "2026-01-12", "2026-02-27"],
    ["CUS-005", "Cooling interface", "The OBC shall be liquid-cooled by the vehicle low-temperature circuit with a coolant inlet temperature of up to 65 °C at 8 L/min (50/50 water-glycol).", "PGM", "A. Mehta", "QM", "High", "2026-01-19", "2026-03-06"],
    ["CUS-006", "Ambient operating range", "The OBC shall operate in ambient temperatures from −40 °C to +85 °C.", "PGM", "A. Mehta", "QM", "Medium", "2026-01-19", "2026-03-06"],
    ["CUS-007", "Charging standard compliance", "The OBC shall comply with IEC 61851-1 control pilot and proximity detection for AC conductive charging.", "PGM", "A. Mehta", "QM", "High", "2026-01-26", "2026-03-13"],
    ["CUS-008", "Vehicle communication", "The OBC shall communicate with the vehicle network over CAN FD (2 Mbit/s data phase) using the OEM communication matrix.", "PGM", "A. Mehta", "QM", "High", "2026-01-26", "2026-03-13"],
    ["CUS-009", "Functional safety", "The OBC shall be developed according to ISO 26262 with safety goals up to ASIL B as defined in the OEM hazard analysis.", "PGM", "A. Mehta", "B", "High", "2026-02-02", "2026-03-20"],
    ["CUS-010", "Electrical isolation", "The OBC shall provide reinforced galvanic isolation between the AC input and the HV DC output according to IEC 60664-1.", "PGM", "A. Mehta", "QM", "High", "2026-02-02", "2026-03-20"],
    ["CUS-011", "Electromagnetic compatibility", "The OBC shall meet CISPR 25 Class 3 conducted and radiated emissions and the OEM immunity specification.", "PGM", "A. Mehta", "QM", "Medium", "2026-02-09", "2026-03-27"],
    ["CUS-012", "Ingress protection", "The OBC housing shall meet IP6K9K and IP67.", "PGM", "A. Mehta", "QM", "Medium", "2026-02-09", "2026-03-27"],
    ["CUS-013", "Low-voltage supply", "The OBC shall operate from the 12 V vehicle supply in the range 9 V to 16 V.", "PGM", "A. Mehta", "QM", "Medium", "2026-01-05", "2026-02-06"],
    ["CUS-014", "Quiescent current", "The OBC shall draw less than 100 µA from the 12 V supply in sleep mode.", "PGM", "A. Mehta", "QM", "Medium", "2026-01-05", "2026-02-06"],
    ["CUS-015", "Diagnostics", "The OBC shall support UDS (ISO 14229) diagnostics and the OEM DTC definitions over CAN FD.", "PGM", "A. Mehta", "QM", "Medium", "2026-02-16", "2026-03-27"],
    ["CUS-016", "Software update", "The OBC shall support software reprogramming over the vehicle network within 10 minutes.", "PGM", "A. Mehta", "QM", "Low", "2026-02-16", "2026-03-27"],
    ["CUS-017", "Service life", "The OBC shall achieve a service life of 15 years or 8,000 charging hours, whichever occurs first.", "PGM", "A. Mehta", "QM", "Medium", "2026-01-12", "2026-02-27"],
    ["CUS-018", "Mass and package", "The OBC mass shall not exceed 7.5 kg and shall fit within the OEM package envelope drawing PE-4471.", "PGM", "A. Mehta", "QM", "Low", "2026-01-12", "2026-02-27"],
  ],
  SYS: [
    ["SYS-001", "Rated output power", "The OBC shall deliver 11.0 kW ±2% continuous DC output power for battery voltages from 350 V to 470 V with 3-phase 400 VAC input.", "SYS", "J. Weber", "QM", "High", "2026-02-16", "2026-04-17"],
    ["SYS-002", "Output current limit", "For battery voltages from 250 V to 350 V the OBC shall limit DC output current to 32 A.", "SYS", "J. Weber", "QM", "High", "2026-02-16", "2026-04-17"],
    ["SYS-003", "Single-phase operation", "The OBC shall operate in single-phase mode and deliver up to 7.4 kW from a 230 VAC supply.", "SYS", "J. Weber", "QM", "Medium", "2026-02-23", "2026-04-24"],
    ["SYS-004", "AC input range", "The OBC shall operate with an AC input of 85–265 VAC phase-to-neutral at 45–65 Hz.", "SYS", "J. Weber", "QM", "Medium", "2026-02-23", "2026-04-10"],
    ["SYS-005", "Power factor", "The OBC shall achieve a power factor of at least 0.99 above 50% load.", "SYS", "J. Weber", "QM", "Low", "2026-03-02", "2026-04-24"],
    ["SYS-006", "Conversion efficiency", "The OBC shall achieve a peak efficiency of at least 95% and at least 94% at rated power (400 VAC 3-phase, 400 V battery).", "SYS", "J. Weber", "QM", "Medium", "2026-03-02", "2026-05-01"],
    ["SYS-007", "Thermal operating envelope", "The OBC shall deliver rated output power (11 kW) with a coolant inlet temperature of up to 65 °C at a flow rate of 8 L/min (50/50 water-glycol), and shall derate output power linearly from 100% at 65 °C to 0% at 75 °C coolant inlet temperature.", "SYS", "S. Rao", "QM", "High", "2026-02-23", "2026-04-24"],
    ["SYS-008", "Junction temperature derating", "The OBC shall reduce output power based on the hottest measured power-stage temperature so that semiconductor junction temperatures remain below 150 °C.", "SYS", "S. Rao", "QM", "High", "2026-03-09", "2026-05-08"],
    ["SYS-009", "Ambient operation", "The OBC shall provide full functionality from −40 °C to +85 °C ambient and shall cold-start at −40 °C.", "SYS", "S. Rao", "QM", "Medium", "2026-03-09", "2026-05-08"],
    ["SYS-010", "Control pilot handling", "The OBC shall measure the control pilot PWM duty cycle and limit AC input current to the EVSE-advertised maximum within 5 s.", "SYS", "J. Weber", "QM", "High", "2026-03-16", "2026-05-15"],
    ["SYS-011", "Proximity detection", "The OBC shall detect the charging cable current capability via the proximty resistor coding and limit AC input current accordingly.", "SYS", "J. Weber", "QM", "Medium", "2026-03-16", "2026-05-15"],
    ["SYS-012", "CAN FD interface", "The OBC shall implement the CAN FD interface per OEM communication matrix v3.2, transmitting the charging status message with a cycle time of 100 ms.", "SYS", "J. Weber", "QM", "High", "2026-03-23", "2026-05-22"],
    ["SYS-013", "Safe state", "On detection of a safety-relevant fault the OBC shall transition to the safe state (DC output disabled, AC relays open) within the fault tolerant time interval of 100 ms.", "SYS", "S. Rao", "B", "High", "2026-03-23", "2026-05-29"],
    ["SYS-014", "HV interlock", "The OBC shall monitor the high-voltage interlock loop (HVIL) and disable HV output within 100 ms of an open loop.", "SYS", "S. Rao", "B", "High", "2026-03-30", "2026-05-29"],
    ["SYS-015", "Galvanic isolation", "The OBC shall provide reinforced galvanic isolation between AC input and DC output, verified with a 4.2 kV DC test voltage for 60 s.", "SYS", "S. Rao", "QM", "High", "2026-03-30", "2026-06-05"],
    ["SYS-016", "Sleep and wake-up", "In sleep mode the OBC shall draw less than 100 µA and shall wake on a control pilot signal or a CAN wake-up frame within 200 ms.", "SYS", "J. Weber", "QM", "Medium", "2026-04-06", "2026-06-05"],
    ["SYS-017", "Diagnostics and DTCs", "The OBC shall provide UDS services and the DTC set defined in the OEM diagnostic specification, including thermal and insulation faults.", "SYS", "J. Weber", "QM", "Medium", "2026-04-13", "2026-06-12"],
    ["SYS-018", "Reprogramming", "The OBC shall provide a flash bootloader supporting reprogramming of the application software over CAN FD in under 10 minutes.", "SYS", "J. Weber", "QM", "Low", "2026-04-13", "2026-06-12"],
  ],
  SAF: [
    ["SAF-001", "Output overvoltage protection", "The OBC shall detect a DC output voltage above 480 V and disable the DC/DC stage within 10 ms.", "FUSA", "L. Fischer", "B", "High", "2026-05-04", "2026-07-10"],
    ["SAF-002", "Output overcurrent protection", "The OBC shall detect a DC output current above 36 A and disable the DC/DC stage within 10 ms.", "FUSA", "L. Fischer", "B", "High", "2026-05-04", "2026-07-10"],
    ["SAF-003", "Overtemperature protection", "The OBC shall detect a power-stage heatsink temperature above 125 °C and transition to the safe state within 100 ms. The threshold shall keep a minimum margin of 20 K above the highest heatsink temperature expected at rated power under the worst-case permitted coolant conditions.", "FUSA", "L. Fischer", "B", "High", "2026-05-11", "2026-07-17"],
    ["SAF-004", "Temperature sensor plausibility", "The OBC shall use two independent power-stage temperature sensors and detect a sensor fault when they deviate by more than 15 K for longer than 500 ms.", "FUSA", "K. Tanaka", "B", "High", "2026-05-11", "2026-07-24"],
    ["SAF-005", "HVIL monitoring", "The OBC shall detect an open HVIL circuit and disable HV output within 100 ms.", "FUSA", "K. Tanaka", "B", "High", "2026-05-18", "2026-07-24"],
    ["SAF-006", "Insulation check at start-up", "The OBC shall verify an isolation resistance above 500 kΩ before enabling the DC output.", "FUSA", "K. Tanaka", "A", "Medium", "2026-05-18", "2026-07-31"],
    ["SAF-007", "Unintended charging prevention", "The OBC shall not transfer power unless a valid charge-enable message is received and the control pilot indicates state C.", "FUSA", "L. Fischer", "B", "High", "2026-05-25", "2026-08-07"],
    ["SAF-008", "Safe state definition", "The safe state shall be: DC/DC gate drivers disabled and AC relays opened, maintained until the next power cycle.", "FUSA", "L. Fischer", "B", "High", "2026-05-25", "2026-08-07"],
    ["SAF-009", "Processor supervision", "An external windowed watchdog shall supervise the main microcontroller and force the safe state on timeout.", "FUSA", "K. Tanaka", "B", "High", "2026-06-01", "2026-08-14"],
    ["SAF-010", "Voltage measurement redundancy", "The DC output voltage shall be measured by two independent paths with a plausibility check tolerance of 2%.", "FUSA", "K. Tanaka", "B", "Medium", "2026-06-01", "2026-08-14"],
    ["SAF-011", "Communication protection", "Charge-enable and current-request messages shall be protected with an E2E profile (CRC and alive counter).", "FUSA", "L. Fischer", "A", "Medium", "2026-06-08", "2026-08-28"],
    ["SAF-012", "DC-link discharge", "The OBC shall actively discharge the DC-link capacitors below 60 V within 2 s after shutdown.", "FUSA", "K. Tanaka", "B", "Medium", "2026-06-08", "2026-08-28"],
    ["SAF-013", "Relay welding detection", "The OBC shall detect a welded AC relay contact at every charging start and inhibit charging.", "FUSA", "L. Fischer", "B", "Medium", "2026-06-15", "2026-09-11"],
    ["SAF-014", "Coolant loss detection", "The OBC shall detect loss of coolant flow when the power-stage temperature gradient exceeds 2 K/s for more than 1 s, and transition to the safe state.", "FUSA", "K. Tanaka", "A", "Medium", "2026-06-15", "2026-09-11"],
    ["SAF-015", "Input overcurrent protection", "The OBC shall detect AC input current above 18 A rms per phase and disable the PFC stage within 20 ms.", "FUSA", "L. Fischer", "B", "Medium", "2026-07-06", "2026-09-25"],
    ["SAF-016", "Safety-relevant fault memory", "Safety-relevant faults shall be stored in non-volatile memory with time stamp and operating conditions.", "FUSA", "K. Tanaka", "A", "Low", "2026-09-14", "2026-12-18"],
  ],
  HW: [
    ["HW-001", "PFC stage", "The PFC stage shall be a 3-phase Vienna rectifier rated for 11.5 kW input using SiC devices.", "PE", "P. Nair", "QM", "High", "2026-06-15", "2026-10-30"],
    ["HW-002", "Isolated DC/DC stage", "The DC/DC stage shall be an isolated CLLC resonant converter with an output range of 250–470 V and a maximum output current of 36 A.", "PE", "P. Nair", "QM", "High", "2026-06-15", "2026-11-13"],
    ["HW-003", "Power semiconductors", "Power switches shall be 1200 V SiC MOSFETs with a rated maximum junction temperature of 175 °C and a design limit of 150 °C.", "PE", "P. Nair", "QM", "High", "2026-06-22", "2026-10-16"],
    ["HW-004", "Cold plate", "The cold plate shall keep the SiC power module case temperature below 105 °C at rated power (maximum 700 W losses) with a 65 °C coolant inlet at 8 L/min. Required thermal resistance: ≤ 0.055 K/W.", "MT", "M. Schulz", "QM", "High", "2026-07-06", "2026-12-18"],
    ["HW-005", "Coolant connectors", "Coolant inlet and outlet shall use Ø18 mm quick connectors per OEM standard, with a total pressure drop of ≤ 150 mbar at 8 L/min and no leakage at 2.5 bar.", "MT", "M. Schulz", "QM", "Medium", "2026-07-06", "2026-11-20"],
    ["HW-006", "Power-stage temperature sensing", "Two NTC sensors shall be placed on the cold plate next to the PFC and DC/DC power modules with ±2 K accuracy over −40 °C to 150 °C.", "PE", "P. Nair", "B", "High", "2026-07-20", "2026-12-11"],
    ["HW-007", "DC voltage sensing", "The DC output voltage shall be measured by two independent, isolated sensing circuits with ±1% accuracy.", "PE", "P. Nair", "B", "High", "2026-07-27", "2026-12-11"],
    ["HW-008", "DC current sensing", "The DC output current shall be measured by a Hall-effect sensor with ±1% accuracy over 0–40 A.", "PE", "P. Nair", "B", "Medium", "2026-07-27", "2026-12-04"],
    ["HW-009", "Gate driver shutdown path", "Isolated gate drivers shall provide desaturation protection and a hardware disable input driven by the safety path.", "PE", "P. Nair", "B", "High", "2026-08-03", "2026-12-18"],
    ["HW-010", "AC relays and pre-charge", "AC input relays shall be rated for 32 A with auxiliary contacts for weld detection, plus a pre-charge circuit.", "PE", "P. Nair", "B", "Medium", "2026-08-10", "2027-01-15"],
    ["HW-011", "HVIL circuit", "The HVIL circuit shall inject a 20 mA test current and detect loop interruption in hardware.", "PE", "P. Nair", "B", "Medium", "2026-08-17", "2026-12-04"],
    ["HW-012", "Insulation monitoring circuit", "The insulation monitoring circuit shall measure isolation resistance from 100 kΩ to 10 MΩ with ±10% accuracy.", "PE", "P. Nair", "A", "Medium", "2026-08-24", "2027-01-22"],
    ["HW-013", "Control microcontroller", "The control board shall use a dual-core lockstep automotive microcontroller capable of ASIL D.", "PE", "P. Nair", "B", "High", "2026-06-22", "2026-11-06"],
    ["HW-014", "External watchdog", "An external windowed watchdog IC shall supervise the microcontroller with a configurable window of 10–50 ms.", "PE", "P. Nair", "B", "Medium", "2026-07-13", "2026-11-27"],
    ["HW-015", "Housing", "The housing shall be die-cast aluminium meeting IP6K9K and IP67, with total OBC mass ≤ 7.5 kg.", "MT", "M. Schulz", "QM", "Medium", "2026-07-06", "2027-01-29"],
    ["HW-016", "Active discharge circuit", "An active discharge circuit shall discharge the DC-link below 60 V within 2 s.", "PE", "P. Nair", "B", "Medium", "2026-09-07", "2027-01-15"],
    ["HW-017", "Low-voltage power supply", "The 12 V supply stage shall operate from 9 V to 16 V and draw less than 80 µA in sleep mode.", "PE", "P. Nair", "QM", "Medium", "2026-09-14", "2027-02-05"],
    ["HW-018", "CAN FD transceiver", "A CAN FD transceiver with selective wake-up shall be used, supporting 2 Mbit/s data phase.", "PE", "P. Nair", "QM", "Medium", "2026-09-21", "2027-02-26"],
  ],
  SW: [
    ["SW-001", "Charging state machine", "The software shall implement the charging state machine (Idle, Ready, Pre-charge, Charging, Derating, Fault, Sleep) with transitions per the system specification.", "SWA", "R. Iyer", "B", "High", "2026-08-03", "2027-01-22"],
    ["SW-002", "Output power control", "The software shall control DC output current and voltage to the requested setpoints with ±1% steady-state accuracy.", "SWA", "R. Iyer", "QM", "High", "2026-08-17", "2027-02-12"],
    ["SW-003", "Thermal derating function", "The software shall limit output power as a function of the estimated coolant inlet temperature: 100% up to 65 °C, decreasing linearly to 0% at 75 °C. It shall also apply the junction-temperature derating and use the lower of the two limits.", "SWA", "R. Iyer", "QM", "High", "2026-09-07", "2027-01-29"],
    ["SW-004", "Coolant inlet temperature estimation", "The software shall estimate the coolant inlet temperature from the two cold-plate NTC sensors and the calculated power-stage losses, with ±3 K accuracy over −40 °C to 75 °C.", "SWA", "R. Iyer", "QM", "Medium", "2026-12-14", "2027-02-26"],
    ["SW-005", "Overtemperature monitor", "The software shall compare each power-stage temperature against the overtemperature threshold defined in SAF-003 (125 °C) every 10 ms and request the safe state after 3 consecutive exceedances.", "SWA", "R. Iyer", "B", "High", "2026-10-05", "2027-01-15"],
    ["SW-006", "Control pilot measurement", "The software shall measure control pilot duty cycle with 0.5% resolution and derive the permitted AC input current per IEC 61851-1.", "SWA", "R. Iyer", "QM", "High", "2026-07-13", "2026-11-20"],
    ["SW-007", "Proximity pilot evaluation", "The software shall evaluate the proximity pilot resistance and limit AC input current to the cable rating.", "SWA", "R. Iyer", "QM", "Medium", "2026-07-13", "2026-11-13"],
    ["SW-008", "CAN FD communication stack", "The software shall implement the CAN FD stack and all messages of OEM communication matrix v3.2.", "SWP", "T. Becker", "QM", "High", "2026-07-20", "2026-12-18"],
    ["SW-009", "E2E protection", "The software shall apply the E2E profile (CRC and alive counter) to charge-enable and current-request messages and reject invalid frames.", "SWP", "T. Becker", "A", "Medium", "2026-08-31", "2027-01-08"],
    ["SW-010", "Charging status message", "The software shall transmit OBC_ChargingStatus with a cycle time of 100 ms, containing charging state, actual output power, available output power and a derating-active flag.", "SWP", "T. Becker", "QM", "Medium", "2026-09-14", "2026-12-23"],
    ["SW-011", "Safe state handling", "On a safe-state request the software shall disable the gate drivers and open the AC relays within 50 ms and latch the state until power cycle.", "SWA", "R. Iyer", "B", "High", "2026-09-21", "2027-02-05"],
    ["SW-012", "Watchdog servicing", "The software shall service the external watchdog within its window from a supervised task and stop servicing on detected program flow errors.", "SWP", "T. Becker", "B", "Medium", "2026-08-10", "2026-12-11"],
    ["SW-013", "Insulation check sequence", "Before enabling DC output the software shall run the insulation measurement and inhibit charging below 500 kΩ.", "SWA", "R. Iyer", "A", "Medium", "2026-10-12", "2027-02-19"],
    ["SW-014", "DTC management", "The software shall manage DTCs per the OEM diagnostic specification, including P1A20 'Thermal derating active' (set when coolant inlet temperature exceeds 65 °C for more than 10 s), P1A21 'Power-stage overtemperature' and P1A22 'Temperature sensor implausible'.", "SWP", "T. Becker", "QM", "Medium", "2026-09-21", "2027-02-12"],
    ["SW-015", "Bootloader", "The software shall provide a UDS-based flash bootloader with signature verification and reprogramming in under 10 minutes.", "SWP", "T. Becker", "QM", "Low", "2027-01-11", "2027-04-30"],
    ["SW-016", "Sleep and wake-up management", "The software shall enter sleep mode after 30 s of inactivity and wake on control pilot or CAN wake-up within 200 ms.", "SWP", "T. Becker", "QM", "Medium", "2026-10-19", "2027-03-05"],
    ["SW-017", "Relay welding check", "At each charging start the software shall check the AC relay auxiliary contacts and inhibit charging on a detected weld.", "SWA", "R. Iyer", "B", "Medium", "2026-11-02", "2027-03-12"],
    ["SW-018", "HVIL monitoring", "The software shall read the HVIL status every 10 ms and request the safe state on an open loop.", "SWA", "R. Iyer", "B", "High", "2026-10-26", "2027-02-26"],
  ],
  TST: [
    ["TST-001", "Rated power endurance test", "Verify 11 kW ±2% continuous output for 4 h at 400 VAC 3-phase input and 400 V battery voltage, with coolant inlet at 65 °C and 8 L/min. Pass: no derating and no DTCs.", "VAL", "D. Kapoor", "QM", "High", "2027-02-01", "2027-04-09"],
    ["TST-002", "Efficiency map", "Measure efficiency over 10–100% output power and 250–470 V battery voltage at 25 °C coolant. Pass: ≥ 94% at rated power and ≥ 95% peak.", "VAL", "D. Kapoor", "QM", "Medium", "2027-02-08", "2027-04-02"],
    ["TST-003", "Thermal derating characterisation", "Verify output power against coolant inlet temperature from 55 °C to 80 °C in 2 K steps: full power up to 65 °C, linear derating to 0% at 75 °C, tolerance ±3% of rated power.", "VAL", "D. Kapoor", "QM", "High", "2027-02-15", "2027-04-02"],
    ["TST-004", "Cold plate thermal characterisation", "Measure cold plate thermal resistance and power module case temperature at 700 W losses with coolant inlet at 65 °C, 8 L/min. Pass: Rth ≤ 0.055 K/W and case ≤ 105 °C.", "VAL", "E. Vogel", "QM", "High", "2026-11-02", "2027-01-08"],
    ["TST-005", "Coolant flow and pressure test", "Verify pressure drop ≤ 150 mbar at 8 L/min and leak tightness at 2.5 bar.", "VAL", "E. Vogel", "QM", "Medium", "2026-10-05", "2026-11-27"],
    ["TST-006", "Overtemperature protection test", "Simulate a heatsink temperature above 125 °C and verify the safe-state transition within 100 ms.", "VAL", "D. Kapoor", "B", "High", "2027-01-18", "2027-03-05"],
    ["TST-007", "Temperature sensor fault injection", "Inject a deviation of more than 15 K between the two NTC sensors and verify sensor fault detection within 500 ms.", "VAL", "D. Kapoor", "B", "Medium", "2027-01-11", "2027-02-26"],
    ["TST-008", "Control pilot conformance", "Verify control pilot and proximity handling against IEC 61851-1 test cases, including current limit reaction within 5 s.", "VAL", "E. Vogel", "QM", "High", "2026-10-19", "2026-12-18"],
    ["TST-009", "CAN FD communication test", "Verify all messages of communication matrix v3.2, including OBC_ChargingStatus transmitted every 100 ms ±10%.", "VAL", "E. Vogel", "QM", "Medium", "2027-01-04", "2027-02-12"],
    ["TST-010", "E2E fault injection", "Inject CRC and alive-counter errors on protected messages and verify that frames are rejected and charging is inhibited.", "VAL", "E. Vogel", "A", "Medium", "2027-01-25", "2027-03-12"],
    ["TST-011", "Safe state timing test", "Inject safety-relevant faults and verify the safe state is reached within the FTTI of 100 ms.", "VAL", "D. Kapoor", "B", "High", "2027-02-01", "2027-03-26"],
    ["TST-012", "HVIL open-loop test", "Open the HVIL circuit during charging and verify HV output is disabled within 100 ms.", "VAL", "D. Kapoor", "B", "High", "2027-01-11", "2027-02-19"],
    ["TST-013", "Insulation monitoring test", "Apply isolation resistances of 300 kΩ and 1 MΩ and verify charging is inhibited and permitted respectively.", "VAL", "D. Kapoor", "A", "Medium", "2027-02-08", "2027-03-19"],
    ["TST-014", "DTC verification", "Verify setting and clearing conditions of all OEM-specified DTCs, including P1A20 at coolant inlet above 65 °C for more than 10 s.", "VAL", "E. Vogel", "QM", "Medium", "2027-03-01", "2027-04-16"],
    ["TST-015", "Reprogramming time test", "Verify full application reprogramming over CAN FD completes in under 10 minutes.", "VAL", "E. Vogel", "QM", "Low", "2027-03-15", "2027-05-07"],
    ["TST-016", "Sleep current test", "Verify sleep current below 100 µA and wake-up within 200 ms on control pilot and CAN wake-up.", "VAL", "E. Vogel", "QM", "Medium", "2027-02-22", "2027-04-02"],
    ["TST-017", "Environmental and EMC validation", "Temperature cycling −40/+85 °C, IP6K9K/IP67 ingress tests and CISPR 25 Class 3 emissions.", "ENV", "H. Braun", "QM", "Medium", "2027-04-05", "2027-06-25"],
    ["TST-018", "Accelerated lifetime test", "Run an 8,000 h equivalent accelerated lifetime profile with coolant inlet cycling between 25 °C and 65 °C. Pass: output power degradation below 2%.", "ENV", "H. Braun", "QM", "High", "2027-03-08", "2027-07-30"],
  ],
};

export const REQUIREMENTS: Requirement[] = (Object.keys(rows) as StageId[]).flatMap((stage) =>
  rows[stage].map(([id, title, text, team, owner, asil, priority, start, end]) => ({
    id, stage, title, text, team, owner, asil, priority, start, end,
  })),
);

/* Traceability: [parent, child]. Link type is inferred from the stages. */
const edges: [string, string][] = [
  // Customer -> System
  ["CUS-001", "SYS-001"], ["CUS-001", "SYS-004"], ["CUS-001", "SYS-005"],
  ["CUS-002", "SYS-003"], ["CUS-002", "SYS-004"],
  ["CUS-003", "SYS-001"], ["CUS-003", "SYS-002"],
  ["CUS-004", "SYS-006"],
  ["CUS-005", "SYS-007"], ["CUS-005", "SYS-008"],
  ["CUS-006", "SYS-008"], ["CUS-006", "SYS-009"],
  ["CUS-007", "SYS-010"], ["CUS-007", "SYS-011"], ["CUS-007", "SYS-016"],
  ["CUS-008", "SYS-012"],
  ["CUS-009", "SYS-013"], ["CUS-009", "SYS-014"],
  ["CUS-010", "SYS-015"],
  ["CUS-013", "SYS-016"], ["CUS-014", "SYS-016"],
  ["CUS-015", "SYS-017"],
  ["CUS-016", "SYS-018"],
  // Customer -> Hardware / Test (mechanical, EMC, lifetime flow down directly)
  ["CUS-012", "HW-015"], ["CUS-018", "HW-015"],
  ["CUS-011", "TST-017"], ["CUS-017", "TST-018"],
  // System -> Safety
  ["SYS-001", "SAF-001"], ["SYS-001", "SAF-010"],
  ["SYS-002", "SAF-002"],
  ["SYS-007", "SAF-003"], ["SYS-007", "SAF-014"],
  ["SYS-008", "SAF-003"], ["SYS-008", "SAF-004"],
  ["SYS-010", "SAF-007"], ["SYS-010", "SAF-013"], ["SYS-010", "SAF-015"],
  ["SYS-012", "SAF-007"], ["SYS-012", "SAF-011"],
  ["SYS-013", "SAF-001"], ["SYS-013", "SAF-002"], ["SYS-013", "SAF-003"], ["SYS-013", "SAF-008"],
  ["SYS-013", "SAF-009"], ["SYS-013", "SAF-010"], ["SYS-013", "SAF-012"], ["SYS-013", "SAF-013"],
  ["SYS-013", "SAF-015"], ["SYS-013", "SAF-016"],
  ["SYS-014", "SAF-005"],
  ["SYS-015", "SAF-006"],
  ["SYS-017", "SAF-016"],
  // System -> Hardware
  ["SYS-001", "HW-001"], ["SYS-001", "HW-002"],
  ["SYS-002", "HW-002"],
  ["SYS-003", "HW-001"], ["SYS-004", "HW-001"], ["SYS-005", "HW-001"],
  ["SYS-006", "HW-001"], ["SYS-006", "HW-002"], ["SYS-006", "HW-003"],
  ["SYS-007", "HW-004"], ["SYS-007", "HW-005"],
  ["SYS-008", "HW-003"], ["SYS-008", "HW-006"],
  ["SYS-009", "HW-015"],
  ["SYS-010", "HW-010"],
  ["SYS-012", "HW-018"],
  ["SYS-015", "HW-002"],
  ["SYS-016", "HW-017"], ["SYS-016", "HW-018"],
  // Safety -> Hardware
  ["SAF-001", "HW-007"], ["SAF-001", "HW-009"],
  ["SAF-002", "HW-008"],
  ["SAF-003", "HW-006"], ["SAF-004", "HW-006"],
  ["SAF-005", "HW-011"],
  ["SAF-006", "HW-012"],
  ["SAF-008", "HW-009"], ["SAF-008", "HW-010"],
  ["SAF-009", "HW-013"], ["SAF-009", "HW-014"],
  ["SAF-010", "HW-007"],
  ["SAF-012", "HW-016"],
  ["SAF-013", "HW-010"],
  ["SAF-015", "HW-001"],
  // System -> Software
  ["SYS-001", "SW-002"], ["SYS-002", "SW-002"],
  ["SYS-003", "SW-001"],
  ["SYS-007", "SW-003"], ["SYS-007", "SW-004"], ["SYS-007", "SW-010"], ["SYS-007", "SW-014"],
  ["SYS-008", "SW-003"],
  ["SYS-010", "SW-001"], ["SYS-010", "SW-006"],
  ["SYS-011", "SW-007"],
  ["SYS-012", "SW-008"], ["SYS-012", "SW-010"],
  ["SYS-013", "SW-011"],
  ["SYS-016", "SW-016"],
  ["SYS-017", "SW-014"],
  ["SYS-018", "SW-015"],
  // Safety -> Software
  ["SAF-003", "SW-005"], ["SAF-004", "SW-005"],
  ["SAF-005", "SW-018"],
  ["SAF-006", "SW-013"],
  ["SAF-007", "SW-001"],
  ["SAF-008", "SW-011"],
  ["SAF-009", "SW-012"],
  ["SAF-011", "SW-009"],
  ["SAF-013", "SW-017"],
  ["SAF-016", "SW-014"],
  // -> Verification
  ["SYS-001", "TST-001"], ["SYS-007", "TST-001"], ["HW-001", "TST-001"], ["HW-002", "TST-001"], ["SW-002", "TST-001"],
  ["SYS-006", "TST-002"], ["HW-001", "TST-002"], ["HW-002", "TST-002"],
  ["SYS-007", "TST-003"], ["SW-003", "TST-003"], ["SW-004", "TST-003"],
  ["HW-004", "TST-004"],
  ["HW-005", "TST-005"],
  ["SAF-003", "TST-006"], ["SW-005", "TST-006"],
  ["SAF-004", "TST-007"], ["HW-006", "TST-007"],
  ["SYS-010", "TST-008"], ["SW-001", "TST-008"], ["SW-006", "TST-008"], ["SW-007", "TST-008"],
  ["SW-008", "TST-009"], ["SW-010", "TST-009"],
  ["SW-009", "TST-010"],
  ["SAF-008", "TST-011"], ["SW-011", "TST-011"], ["HW-009", "TST-011"], ["SW-012", "TST-011"],
  ["SW-018", "TST-012"], ["HW-011", "TST-012"],
  ["SW-013", "TST-013"], ["HW-012", "TST-013"],
  ["SW-014", "TST-014"],
  ["SW-015", "TST-015"],
  ["HW-017", "TST-016"], ["SW-016", "TST-016"],
  ["SYS-009", "TST-017"], ["HW-015", "TST-017"],
  ["HW-003", "TST-018"], ["HW-004", "TST-018"],
];

const stageOf = (id: string) => id.split("-")[0] as StageId;

function linkType(from: string, to: string): LinkType {
  const a = stageOf(from), b = stageOf(to);
  if (b === "TST") return "verifies";
  if (a === "SAF") return "allocates";
  if (a === "CUS") return "derives";
  if (b === "SAF") return "derives";
  return "refines";
}

export const LINKS: Link[] = edges.map(([from, to]) => ({ from, to, type: linkType(from, to) }));

export const LINK_LABEL: Record<LinkType, string> = {
  derives: "derived into",
  refines: "refined by",
  allocates: "allocated to",
  verifies: "verified by",
};

/* Demo scenarios, surfaced in the UI so the interview demo is one click away. */
export interface Scenario {
  id: string;
  label: string;
  kind: "cascading" | "limited" | "editorial" | "generic";
  requirementId: string;
  mode: "comment" | "edit";
  comment: string;
  proposedText?: string;
  author: string;
  expect: string;
}

export const SCENARIOS: Scenario[] = [
  {
    id: "coolant",
    label: "Coolant inlet raised to 70 °C",
    kind: "cascading",
    requirementId: "SYS-007",
    mode: "comment",
    author: "Dr. F. Hoffmann (Thermal reviewer)",
    comment:
      "OEM change notice CN-0412: the low-temperature cooling loop can now reach 70 °C at the OBC inlet. Rated 11 kW output must be maintained up to 70 °C, with linear derating to zero at 80 °C. Please update this requirement.",
    expect: "Cascades through safety, hardware, software and verification.",
  },
  {
    id: "cycle",
    label: "Status message to 50 ms",
    kind: "limited",
    requirementId: "SW-010",
    mode: "comment",
    author: "N. Okafor (Network reviewer)",
    comment:
      "Per OEM communication matrix v3.3, OBC_ChargingStatus must be sent every 50 ms instead of 100 ms. Please update.",
    expect: "Contained to software and one verification test.",
  },
  {
    id: "typo",
    label: "Spelling and terminology fix",
    kind: "editorial",
    requirementId: "SYS-011",
    mode: "comment",
    author: "C. Martin (Requirements QA)",
    comment:
      "Editorial: 'proximty' is misspelled, and please write 'proximity pilot (PP)' consistently with the glossary. No technical change intended.",
    expect: "No impact.",
  },
  {
    id: "generic",
    label: "Generic review comment",
    kind: "generic",
    requirementId: "SYS-001",
    mode: "comment",
    author: "B. Schneider (Chief engineer)",
    comment: "Reviewed, looks fine to me. Please make sure the team is aware of this before the next gate review.",
    expect: "No impact.",
  },
  {
    id: "reword",
    label: "Reworded requirement text",
    kind: "editorial",
    requirementId: "SYS-005",
    mode: "edit",
    author: "C. Martin (Requirements QA)",
    comment: "Reworded for readability; meaning unchanged.",
    proposedText: "Above 50% load, the OBC shall achieve a power factor of at least 0.99.",
    expect: "No impact.",
  },
];

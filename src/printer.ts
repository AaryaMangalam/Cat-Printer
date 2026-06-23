import { CatPrinter } from "@opuu/cat-printer";

/** True if the browser exposes the Web Bluetooth API. */
export function bluetoothAvailable(): boolean {
  return typeof navigator !== "undefined" && "bluetooth" in navigator;
}

export interface PrintSettings {
  /** Delay between sending each row, in ms. Paces the printer's buffer. */
  rowDelayMs: number;
}

// This printer's firmware ignores the energy command (darkness is fixed), but
// we still send it with a sensible max value to keep the proven job sequence.
const ENERGY = 0xffff;

// --- Cat printer command protocol (from the rbaron/catprinter reverse-eng) ---
// The SDK omits the lattice wrapper and set-quality/energy framing that the
// printer needs for a job, so energy never takes effect. We build the proven
// command sequence ourselves and send it over the SDK's BLE connection.

function crc8(data: number[]): number {
  let crc = 0;
  for (const byte of data) {
    crc ^= byte & 0xff;
    for (let i = 0; i < 8; i++) {
      crc = crc & 0x80 ? ((crc << 1) ^ 0x07) & 0xff : (crc << 1) & 0xff;
    }
  }
  return crc & 0xff;
}

function command(cmd: number, payload: number[]): Uint8Array {
  return new Uint8Array([
    0x51,
    0x78,
    cmd,
    0x00,
    payload.length & 0xff,
    (payload.length >> 8) & 0xff,
    ...payload,
    crc8(payload),
    0xff,
  ]);
}

const GET_DEV_STATE = command(0xa3, [0x00]);
const SET_QUALITY_200 = command(0xa4, [0x32]);
const APPLY_ENERGY = command(0xbe, [0x01]);
const LATTICE_START = command(0xa6, [0xaa, 0x55, 0x17, 0x38, 0x44, 0x5f, 0x5f, 0x5f, 0x44, 0x38, 0x2c]);
const LATTICE_END = command(0xa6, [0xaa, 0x55, 0x17, 0, 0, 0, 0, 0, 0, 0, 0x17]);
const setEnergy = (energy: number) => command(0xaf, [(energy >> 8) & 0xff, energy & 0xff]);
const feed = (lines: number) => command(0xa1, [lines & 0xff, (lines >> 8) & 0xff]);
const printRow = (row: Uint8Array) => command(0xa2, Array.from(row));

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// A single printer instance is reused across prints so we don't re-prompt the
// browser's device chooser every time.
let printer: CatPrinter | null = null;

async function ensureConnected(): Promise<CatPrinter> {
  if (printer && printer.isConnected()) return printer;
  printer = new CatPrinter({ debug: true });
  // connect() opens the browser's Bluetooth device chooser; it must run inside
  // a user gesture (the Print button click), so keep it first in that chain.
  await printer.connect();
  return printer;
}

// Minimal shape of the GATT characteristic we write raw command bytes to. We
// reach into the SDK's connection rather than re-implementing BLE setup.
interface RawWritable {
  writeValueWithoutResponse(value: Uint8Array): Promise<void>;
}

function txCharacteristic(p: CatPrinter): RawWritable {
  const tx = (p as unknown as { txCharacteristic: RawWritable | null }).txCharacteristic;
  if (!tx) throw new Error("Printer connection is not ready.");
  return tx;
}

/**
 * Connect (if needed) and print the given 1-bit rows using the full job
 * sequence, applying the requested darkness and pacing each row.
 */
export async function printRows(rows: Uint8Array[], settings: PrintSettings): Promise<void> {
  const p = await ensureConnected();
  const tx = txCharacteristic(p);
  const write = (bytes: Uint8Array) => tx.writeValueWithoutResponse(bytes);

  // Job preamble: quality, darkness, then open the lattice (drawing) section.
  await write(GET_DEV_STATE);
  await write(SET_QUALITY_200);
  await write(setEnergy(ENERGY));
  await write(APPLY_ENERGY);
  await write(LATTICE_START);

  for (const row of rows) {
    await write(printRow(row));
    if (settings.rowDelayMs > 0) await sleep(settings.rowDelayMs);
  }

  // Job epilogue: feed clear of the tear bar, then close the lattice.
  await write(feed(80));
  await write(LATTICE_END);
  await write(GET_DEV_STATE);
}

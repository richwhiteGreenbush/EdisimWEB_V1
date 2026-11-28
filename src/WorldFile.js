// Explicit save/load of the whole world as a portable .json file, distinct from the
// automatic IndexedDB persistence -- this lets a user back up or share a specific
// world state, or roll back to one, separate from "whatever I last touched."

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(base64, type) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type });
}

async function serializeRecord(record) {
  if (!record.files) return record;
  const files = await Promise.all(
    record.files.map(async (f) => ({ name: f.name, type: f.type, dataBase64: await blobToBase64(f.data) }))
  );
  return { ...record, files };
}

function deserializeRecord(record) {
  if (!record.files) return record;
  const files = record.files.map((f) => ({ name: f.name, type: f.type, data: base64ToBlob(f.dataBase64, f.type) }));
  return { ...record, files };
}

// The world file's TEXT: what Save World downloads and what Share My World uploads, so the two
// can never disagree about what a world file is.
export async function worldPayloadText(records) {
  const serialized = await Promise.all(records.map(serializeRecord));
  return JSON.stringify({ format: 'edusim-world', version: 1, exportedAt: Date.now(), records: serialized });
}

export async function exportWorldToFile(records) {
  const blob = new Blob([await worldPayloadText(records)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  try {
    const a = document.createElement('a');
    a.href = url;
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    a.download = `edusim-world-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
}

// The one place a world file's TEXT becomes records, whatever brought the text in.
//
// Split out of readWorldFile so that opening a world from a link (WorldLink.js) and
// opening one from the file picker cannot drift into validating different things -- the
// link path is the one that runs without a human having chosen the file, so it is the one
// that most needs the same checks.
export function parseWorldPayload(text) {
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  if (!payload || !Array.isArray(payload.records)) {
    throw new Error('That file is not an Edusim world save.');
  }
  return payload.records.map(deserializeRecord);
}

export async function readWorldFile(file) {
  return parseWorldPayload(await file.text());
}

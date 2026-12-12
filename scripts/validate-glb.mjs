import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const glbRoot = path.join(root, "public", "3d");
const registryPath = path.join(root, "src", "three", "scultaComponents.ts");

async function glbFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await glbFiles(fullPath)));
    else if (entry.name.endsWith(".glb")) files.push(fullPath);
  }
  return files;
}

function parseGlb(bytes, relativePath) {
  const errors = [];
  if (bytes.length < 20) return { errors: [`${relativePath}: file too small`], summary: null };
  const magic = bytes.toString("ascii", 0, 4);
  const version = bytes.readUInt32LE(4);
  const declaredLength = bytes.readUInt32LE(8);
  if (magic !== "glTF") errors.push(`${relativePath}: invalid magic`);
  if (version !== 2) errors.push(`${relativePath}: unsupported GLB version ${version}`);
  if (declaredLength !== bytes.length) {
    errors.push(`${relativePath}: declared length ${declaredLength} != file length ${bytes.length}`);
  }

  const jsonLength = bytes.readUInt32LE(12);
  const jsonType = bytes.toString("ascii", 16, 20);
  if (jsonType !== "JSON") errors.push(`${relativePath}: first chunk is not JSON`);
  if (20 + jsonLength > bytes.length) {
    errors.push(`${relativePath}: JSON chunk exceeds file`);
    return { errors, summary: null };
  }

  let json;
  try {
    json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString("utf8").trimEnd());
  } catch (error) {
    errors.push(`${relativePath}: invalid JSON (${error.message})`);
    return { errors, summary: null };
  }

  if (json.asset?.version !== "2.0") errors.push(`${relativePath}: asset.version is not 2.0`);
  const bufferViews = json.bufferViews ?? [];
  let binStart = null;
  const binChunkStart = 20 + jsonLength;
  if (binChunkStart + 8 <= bytes.length && bytes.toString("ascii", binChunkStart + 4, binChunkStart + 8) === "BIN\0") {
    binStart = binChunkStart + 8;
  }
  for (const [imageIndex, image] of (json.images ?? []).entries()) {
    if (!["image/jpeg", "image/png", "image/webp", "image/ktx2"].includes(image.mimeType)) {
      errors.push(`${relativePath}: image ${imageIndex} has unsupported mimeType ${image.mimeType}`);
    }
    const bufferView = bufferViews[image.bufferView];
    if (!bufferView) {
      errors.push(`${relativePath}: image ${imageIndex} references missing bufferView`);
      continue;
    }
    if (image.mimeType === "image/ktx2") {
      if (binStart === null) {
        errors.push(`${relativePath}: image ${imageIndex} is KTX2 but GLB has no BIN chunk`);
        continue;
      }
      const offset = binStart + (bufferView.byteOffset ?? 0);
      const magic = [...bytes.subarray(offset, offset + 8)];
      const ktx2Magic = [0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb];
      if (magic.length !== ktx2Magic.length || magic.some((value, index) => value !== ktx2Magic[index])) {
        errors.push(`${relativePath}: image ${imageIndex} declares image/ktx2 but does not start with KTX2 magic`);
      }
    }
    if (image.mimeType === "image/webp") {
      if (binStart === null) {
        errors.push(`${relativePath}: image ${imageIndex} is WebP but GLB has no BIN chunk`);
        continue;
      }
      const offset = binStart + (bufferView.byteOffset ?? 0);
      const riff = bytes.toString("ascii", offset, offset + 4);
      const webp = bytes.toString("ascii", offset + 8, offset + 12);
      if (riff !== "RIFF" || webp !== "WEBP") {
        errors.push(`${relativePath}: image ${imageIndex} declares image/webp but does not start with RIFF/WEBP magic`);
      }
    }
  }

  if (!Array.isArray(json.scenes) || json.scenes.length === 0) {
    errors.push(`${relativePath}: no scenes`);
  }
  for (const scene of json.scenes ?? []) {
    for (const node of scene.nodes ?? []) {
      if (!Number.isInteger(node) || node < 0 || node >= (json.nodes?.length ?? 0)) {
        errors.push(`${relativePath}: scene references missing node ${node}`);
      }
    }
  }

  for (const [index, accessor] of (json.accessors ?? []).entries()) {
    if (accessor.bufferView !== undefined && accessor.bufferView >= bufferViews.length) {
      errors.push(`${relativePath}: accessor ${index} references missing bufferView`);
    }
    if (!Number.isFinite(accessor.count) || accessor.count <= 0) {
      errors.push(`${relativePath}: accessor ${index} has invalid count`);
    }
  }

  let triangles = 0;
  for (const [meshIndex, mesh] of (json.meshes ?? []).entries()) {
    for (const [primitiveIndex, primitive] of (mesh.primitives ?? []).entries()) {
      if (primitive.material !== undefined && primitive.material >= (json.materials?.length ?? 0)) {
        errors.push(`${relativePath}: mesh ${meshIndex}/${primitiveIndex} references missing material`);
      }
      const positionAccessor = json.accessors?.[primitive.attributes?.POSITION];
      if (!positionAccessor) {
        errors.push(`${relativePath}: mesh ${meshIndex}/${primitiveIndex} has no POSITION accessor`);
        continue;
      }
      const indexAccessor = primitive.indices === undefined ? undefined : json.accessors[primitive.indices];
      const vertexOrIndexCount = indexAccessor?.count ?? positionAccessor.count;
      if (primitive.mode === undefined || primitive.mode === 4) triangles += Math.floor(vertexOrIndexCount / 3);
    }
  }

  return {
    errors,
    summary: {
      bytes: bytes.length,
      nodes: json.nodes?.length ?? 0,
      meshes: json.meshes?.length ?? 0,
      materials: json.materials?.length ?? 0,
      triangles,
      extensionsUsed: json.extensionsUsed ?? [],
    },
  };
}

const files = await glbFiles(glbRoot);
const errors = [];
let totalBytes = 0;
let totalTriangles = 0;
const extensionCounts = new Map();

for (const file of files) {
  const relativePath = path.relative(root, file).replaceAll(path.sep, "/");
  const bytes = await readFile(file);
  const { errors: fileErrors, summary } = parseGlb(bytes, relativePath);
  errors.push(...fileErrors);
  if (summary) {
    totalBytes += summary.bytes;
    totalTriangles += summary.triangles;
    console.log(
      `${relativePath}\t${summary.bytes} B\t${summary.meshes} meshes\t${summary.materials} materials\t${summary.triangles} tris`,
    );
    for (const extension of summary.extensionsUsed) {
      extensionCounts.set(extension, (extensionCounts.get(extension) ?? 0) + 1);
    }
  }
}

const registry = await readFile(registryPath, "utf8");
const registryPaths = [...registry.matchAll(/glbPath:\s*"([^"]+\.glb)"/g)].map((match) => match[1]);
for (const registryPathValue of registryPaths) {
  const absolute = path.join(root, "public", registryPathValue);
  try {
    await readFile(absolute);
  } catch {
    errors.push(`src/three/scultaComponents.ts: missing registered GLB ${registryPathValue}`);
  }
}

console.log(`\nValidated ${files.length} GLBs (${registryPaths.length} registry paths)`);
console.log(`Total GLB bytes: ${totalBytes}`);
console.log(`Total indexed triangles (all files): ${totalTriangles}`);
console.log(`Extensions: ${[...extensionCounts.entries()].map(([name, count]) => `${name}×${count}`).join(", ") || "none"}`);

if (errors.length > 0) {
  console.error(`\n${errors.length} validation error(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
console.log("GLB validation passed.");

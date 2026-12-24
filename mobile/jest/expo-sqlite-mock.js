/* global jest */
// Mock d'expo-sqlite pour Jest, adossé à sql.js (SQLite compilé en WebAssembly) :
// les requêtes SQL sont réellement exécutées. Chaque « fichier » de base reste en mémoire
// après closeAsync (comme sur l'appareil), ce qui permet de simuler un redémarrage.
const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

let sqlPromise = null;
function getSql() {
  if (!sqlPromise) {
    const wasmBinary = fs.readFileSync(path.join(path.dirname(require.resolve('sql.js')), 'sql-wasm.wasm'));
    sqlPromise = initSqlJs({ wasmBinary });
  }
  return sqlPromise;
}

/** Nom de fichier → base sql.js (le « disque »). */
const files = new Map();

function normalizeParams(params) {
  if (params === undefined) return [];
  return params.map((p) => (p === undefined ? null : p));
}

function makeDatabase(name, raw) {
  let closed = false;
  const ensureOpen = () => {
    if (closed) throw new Error(`Database ${name} is closed`);
  };
  const all = (sql, params) => {
    ensureOpen();
    const stmt = raw.prepare(sql);
    try {
      stmt.bind(normalizeParams(params));
      const rows = [];
      while (stmt.step()) rows.push(stmt.getAsObject());
      return rows;
    } finally {
      stmt.free();
    }
  };
  const db = {
    databaseName: name,
    execAsync: jest.fn(async (sql) => {
      ensureOpen();
      raw.exec(sql);
    }),
    runAsync: jest.fn(async (sql, params) => {
      ensureOpen();
      raw.run(sql, normalizeParams(params));
      const id = raw.exec('SELECT last_insert_rowid() AS id');
      return { changes: raw.getRowsModified(), lastInsertRowId: id[0]?.values[0][0] ?? 0 };
    }),
    getAllAsync: jest.fn(async (sql, params) => all(sql, params)),
    getFirstAsync: jest.fn(async (sql, params) => all(sql, params)[0] ?? null),
    withTransactionAsync: jest.fn(async (task) => {
      ensureOpen();
      raw.exec('BEGIN');
      try {
        await task();
        raw.exec('COMMIT');
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    }),
    closeAsync: jest.fn(async () => {
      closed = true;
    }),
  };
  return db;
}

module.exports = {
  openDatabaseAsync: jest.fn(async (name) => {
    const SQL = await getSql();
    if (!files.has(name)) files.set(name, new SQL.Database());
    return makeDatabase(name, files.get(name));
  }),
  deleteDatabaseAsync: jest.fn(async (name) => {
    const raw = files.get(name);
    if (raw) raw.close();
    files.delete(name);
  }),
  /** Tests : noms des fichiers de base présents sur le « disque ». */
  __listFiles: () => [...files.keys()],
  /** Tests : contenu brut d'un fichier (pour vérifier qu'aucun jeton n'y figure). */
  __dumpFile: (name) => {
    const raw = files.get(name);
    if (!raw) return '';
    return JSON.stringify(
      raw
        .exec("SELECT name FROM sqlite_master WHERE type = 'table'")
        .flatMap((t) => t.values.map((v) => v[0]))
        .map((table) => raw.exec(`SELECT * FROM ${table}`)),
    );
  },
  __reset: () => {
    for (const raw of files.values()) raw.close();
    files.clear();
  },
};

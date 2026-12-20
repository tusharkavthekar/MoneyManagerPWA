/* IndexedDB data layer: no server or backend required. */
const MoneyDB = (() => {
  const DB_NAME = "MoneyManagerDB";
  const DB_VERSION = 1;
  let db;
  function open() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains("transactions")) {
          const store = d.createObjectStore("transactions", { keyPath: "id", autoIncrement: true });
          store.createIndex("date", "date", { unique: false });
          store.createIndex("type", "type", { unique: false });
        }
        if (!d.objectStoreNames.contains("settings")) d.createObjectStore("settings", { keyPath: "key" });
      };
      req.onsuccess = () => { db = req.result; resolve(db); };
      req.onerror = () => reject(req.error);
    });
  }
  function store(name, mode="readonly") { return db.transaction(name, mode).objectStore(name); }
  function request(req) { return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);}); }
  async function all() { return request(store("transactions").getAll()); }
  async function add(record) { return request(store("transactions","readwrite").add(record)); }
  async function remove(id) { return request(store("transactions","readwrite").delete(Number(id))); }
  async function clearTransactions() { return request(store("transactions","readwrite").clear()); }
  async function getSetting(key) { const r=await request(store("settings").get(key)); return r ? r.value : undefined; }
  async function setSetting(key,value) { return request(store("settings","readwrite").put({key,value})); }
  async function clearAll() {
    await new Promise((resolve,reject)=>{const tx=db.transaction(["transactions","settings"],"readwrite");tx.objectStore("transactions").clear();tx.objectStore("settings").clear();tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
  }
  return {open,all,add,remove,clearTransactions,getSetting,setSetting,clearAll};
})();
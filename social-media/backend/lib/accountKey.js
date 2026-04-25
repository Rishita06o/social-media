/** Match frontend getAccountKey / registry identity. */
function accountKeyFromDoc(doc) {
  if (!doc) return "";
  const o = doc.toObject ? doc.toObject() : doc;
  return o.email || o.number || o.userName || "";
}

function normalizeKeyWithRegistry(key, users) {
  if (!key) return "";
  const row = (users || []).find((u) => accountKeyFromDoc(u) === key);
  if (row) return accountKeyFromDoc(row);
  return key;
}

module.exports = { accountKeyFromDoc, normalizeKeyWithRegistry };

/**
 * In-memory social graph mutations (aligned with frontend socialConnections).
 */

function emptyState() {
  return { following: {}, outgoing: {}, incoming: {} };
}

function uniqPush(arr, id) {
  if (!arr.includes(id)) arr.push(id);
}

function removeFrom(arr, id) {
  const i = arr.indexOf(id);
  if (i >= 0) arr.splice(i, 1);
}

function normalizeKey(key, users) {
  if (!key) return "";
  const row = (users || []).find(
    (u) => (u.email || u.number || u.userName) === key,
  );
  if (row) return row.email || row.number || row.userName;
  return key;
}

function sendFollowOrRequest(state, fromKey, toKey, privateTarget) {
  const nf = normalizeKey(fromKey, []);
  const nt = normalizeKey(toKey, []);
  if (!nf || !nt || nf === nt) return { state, result: "self" };
  const f = state.following[nf] || [];
  if (f.includes(nt)) return { state, result: "noop" };
  const out = state.outgoing[nf] || [];
  if (out.includes(nt)) return { state, result: "noop" };

  if (!privateTarget) {
    state.following[nf] = [...f, nt];
    return { state, result: "following" };
  }

  state.outgoing[nf] = [...out, nt];
  const inc = state.incoming[nt] || [];
  state.incoming[nt] = [...inc, nf];
  return { state, result: "pending" };
}

/** Uses registry users to normalize keys. */
function sendFollowOrRequestWithUsers(state, users, fromKey, toKey, privateTarget) {
  const nf = normalizeKey(fromKey, users);
  const nt = normalizeKey(toKey, users);
  if (!nf || !nt || nf === nt) return { state, result: "self" };
  const f = state.following[nf] || [];
  if (f.includes(nt)) return { state, result: "noop" };
  const out = state.outgoing[nf] || [];
  if (out.includes(nt)) return { state, result: "noop" };

  if (!privateTarget) {
    state.following[nf] = [...f, nt];
    return { state, result: "following" };
  }

  state.outgoing[nf] = [...out, nt];
  const inc = state.incoming[nt] || [];
  state.incoming[nt] = [...inc, nf];
  return { state, result: "pending" };
}

function cancelOutgoingRequest(state, fromKey, toKey, users) {
  const nf = normalizeKey(fromKey, users);
  const nt = normalizeKey(toKey, users);
  if (!nf || !nt) return state;
  const out = state.outgoing[nf];
  if (!Array.isArray(out) || !out.includes(nt)) return state;
  removeFrom(out, nt);
  if (out.length === 0) delete state.outgoing[nf];
  const inc = state.incoming[nt];
  if (Array.isArray(inc)) {
    removeFrom(inc, nf);
    if (inc.length === 0) delete state.incoming[nt];
  }
  return state;
}

function unfollowState(state, users, fromKey, toKey) {
  const nf = normalizeKey(fromKey, users);
  const nt = normalizeKey(toKey, users);
  if (!nf || !nt) return state;
  const f = state.following[nf];
  if (!Array.isArray(f) || !f.includes(nt)) return state;
  removeFrom(f, nt);
  if (f.length === 0) delete state.following[nf];
  return state;
}

function acceptFollowRequestState(state, users, targetKey, fromKey) {
  const nf = normalizeKey(fromKey, users);
  const targetBuckets = [
    normalizeKey(targetKey, users),
    targetKey,
  ].filter(Boolean);

  let tb = null;
  let fromInList = null;
  for (const t of new Set(targetBuckets)) {
    const inc = state.incoming[t];
    if (!Array.isArray(inc)) continue;
    if (inc.includes(nf)) {
      tb = t;
      fromInList = nf;
      break;
    }
    if (inc.includes(fromKey)) {
      tb = t;
      fromInList = fromKey;
      break;
    }
  }
  if (tb == null || fromInList == null) return state;

  const inc = state.incoming[tb];
  removeFrom(inc, fromInList);
  if (inc.length === 0) delete state.incoming[tb];

  const out = state.outgoing[nf];
  if (Array.isArray(out)) {
    removeFrom(out, normalizeKey(targetKey, users));
    removeFrom(out, targetKey);
    if (out.length === 0) delete state.outgoing[nf];
  }
  const followTo = normalizeKey(targetKey, users);
  const f = state.following[nf] || [];
  uniqPush(f, followTo);
  state.following[nf] = f;
  return state;
}

module.exports = {
  emptyState,
  sendFollowOrRequestWithUsers,
  cancelOutgoingRequest,
  unfollowState,
  acceptFollowRequestState,
};

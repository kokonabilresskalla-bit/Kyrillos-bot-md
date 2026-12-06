// KYRILLOS MD — safe identity helpers for main/sub-bot socket registry.
// Phone-number keys are only extracted from explicit PN JIDs (or explicit raw phone strings).
// LID numeric parts are never treated as phone numbers.

const clean = (value) => String(value ?? '').trim();

export function normalizeSocketIdentity(value) {
  const raw = clean(value);
  if (!raw) return '';

  if (/^\+?[0-9\s().-]{8,22}$/.test(raw)) {
    const digits = raw.replace(/\D/g, '');
    return /^\d{8,15}$/.test(digits) ? `pn:${digits}` : '';
  }

  const at = raw.lastIndexOf('@');
  if (at < 0) return '';
  const user = raw.slice(0, at).split(':')[0].replace(/^\+/, '');
  const server = raw.slice(at + 1).toLowerCase();

  if ((server === 's.whatsapp.net' || server === 'c.us' || server === 'hosted') && /^\d{8,15}$/.test(user)) {
    return `pn:${user}`;
  }
  if ((server === 'lid' || server === 'hosted.lid') && user) {
    return `lid:${user}@${server}`;
  }
  return '';
}

export function getSocketIdentityTokens(source) {
  const user = source?.user || source?.authState?.creds?.me || source?.me || {};
  const credsMe = source?.authState?.creds?.me || source?.creds?.me || {};
  const values = [
    user.id, user.jid, user.lid, user.phoneNumber, user.pn,
    credsMe.id, credsMe.jid, credsMe.lid, credsMe.phoneNumber, credsMe.pn,
  ];
  return new Set(values.map(normalizeSocketIdentity).filter(Boolean));
}

export function getCredentialIdentityTokens(creds) {
  const me = creds?.me || {};
  return new Set([me.id, me.jid, me.lid, me.phoneNumber, me.pn].map(normalizeSocketIdentity).filter(Boolean));
}

export function getPhoneNumberTokens(source) {
  return new Set([...getSocketIdentityTokens(source)].filter((key) => key.startsWith('pn:')));
}

export function sameSocketAccount(a, b) {
  const aa = getSocketIdentityTokens(a);
  if (!aa.size) return false;
  const bb = getSocketIdentityTokens(b);
  for (const key of aa) if (bb.has(key)) return true;
  return false;
}

export function socketMatchesPhone(source, phoneNumber) {
  const digits = clean(phoneNumber).replace(/\D/g, '');
  if (!/^\d{8,15}$/.test(digits)) return false;
  return getPhoneNumberTokens(source).has(`pn:${digits}`);
}

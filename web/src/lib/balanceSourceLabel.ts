/** Label dropdown: nama akun, plus provider bila ada. */
export function balanceSourceOptionLabel(s: {
  name: string;
  provider?: string;
}): string {
  const provider = s.provider?.trim();
  if (provider) {
    return `${s.name} - ${provider}`;
  }
  return s.name;
}
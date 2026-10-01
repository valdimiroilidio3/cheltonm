export const ADMIN_BASE_PATH = "/adminchelton";

export function isAdminPath(pathname: string) {
  return pathname === ADMIN_BASE_PATH || pathname.startsWith(`${ADMIN_BASE_PATH}/`);
}
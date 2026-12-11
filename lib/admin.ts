import { cookies } from 'next/headers';

export async function isCurrentUserAdmin(): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    const all = cookieStore.getAll();

    for (const c of all) {
      const name = c.name.toLowerCase();
      const val = decodeURIComponent(c.value).toLowerCase();

      // Ajuste aqui caso use um cookie específico do seu login
      if (name === 'meu_cookie_admin' && val.length > 0) {
        return true;
      }

      if (
        (name.includes('admin') || name.includes('role')) &&
        (val === '1' || val === 'true' || val === 'admin')
      ) {
        return true;
      }

      try {
        const parsed = JSON.parse(decodeURIComponent(c.value)) as Record<string, unknown>;
        if (
          parsed.role === 'admin' ||
          parsed.isAdmin === true ||
          parsed.is_admin === true ||
          parsed.admin === true
        ) {
          return true;
        }
      } catch {
        // não é JSON
      }
    }

    return false;
  } catch {
    return false;
  }
}
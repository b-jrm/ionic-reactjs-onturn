const PREFIX = 'onturn.';

export const Storage = {

  set(key: string, value: unknown): void {
    localStorage.setItem(
      PREFIX + key,
      JSON.stringify(value)
    );
  },

  get<T>(key: string): T | null {
    const value = localStorage.getItem(PREFIX + key);

    if (value === null) return null;

    try {
      return JSON.parse(value) as T;
    } catch {
      return null;
    }
  },

  remove(key: string): void {
    localStorage.removeItem(PREFIX + key);
  },

  clear(): void {
    Object.keys(localStorage)
      .filter(key => key.startsWith(PREFIX))
      .forEach(key => localStorage.removeItem(key));
  }

};
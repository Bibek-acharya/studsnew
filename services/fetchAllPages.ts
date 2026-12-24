// The news endpoints cap `limit` at 50, so a full list takes several requests.
export async function fetchAllPages<T>(
  getPage: (page: number, limit: number) => Promise<T[]>,
): Promise<T[]> {
  const limit = 50;
  const all: T[] = [];
  for (let page = 1; ; page++) {
    const batch = await getPage(page, limit);
    all.push(...batch);
    if (batch.length < limit) return all;
  }
}

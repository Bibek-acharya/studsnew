import { fetchAllPages } from "../fetchAllPages";

it("keeps requesting until a short page", async () => {
  const items = Array.from({ length: 120 }, (_, i) => i);
  const getPage = jest.fn(async (page: number, limit: number) =>
    items.slice((page - 1) * limit, page * limit),
  );
  expect(await fetchAllPages(getPage)).toEqual(items);
  expect(getPage).toHaveBeenCalledTimes(3);
});
